import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  QUOTE_CATEGORIES,
  categorizeQuote,
  isValidCategory,
  normalizeQuoteKey,
  type HistoryPayload,
  type HistorySortOrder,
  type HistoryViewMode,
  type QuoteCategory,
  type QuoteRecord,
} from '../lib/quotes.ts';

interface SqlQuoteRow {
  id: number;
  text: string;
  author: string;
  category: string;
  favorite: number;
  fetched_at: string;
}

export interface HistoryQueryOptions {
  view?: HistoryViewMode;
  category?: string;
  sort?: HistorySortOrder;
  limit?: number;
}

export interface QuoteDatabase {
  insertQuoteIfUnique: (input: {
    text: string;
    author: string;
    category?: QuoteCategory;
    fetchedAt?: string;
  }) => { quote: QuoteRecord; isDuplicate: boolean };
  getHistory: (options?: HistoryQueryOptions) => HistoryPayload;
  setFavorite: (id: number, favorite: boolean) => QuoteRecord | null;
  getQuoteById: (id: number) => QuoteRecord | null;
  close: () => void;
}

function mapRow(row: SqlQuoteRow): QuoteRecord {
  const category: QuoteCategory = isValidCategory(row.category)
    ? row.category
    : categorizeQuote(row.text, row.author);

  return {
    id: Number(row.id),
    text: String(row.text),
    author: String(row.author),
    category,
    favorite: Number(row.favorite) === 1,
    fetched_at: String(row.fetched_at),
  };
}

export function createQuoteDatabase(dbPath: string): QuoteDatabase {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS quote_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Reflection',
      favorite INTEGER NOT NULL DEFAULT 0,
      fetched_at TEXT NOT NULL,
      normalized_key TEXT UNIQUE
    );
  `);

  // Safe schema migrations for existing SQLite files created before favorite/category columns
  const columns = db.prepare('PRAGMA table_info(quote_history)').all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));

  if (!columnNames.has('category')) {
    db.exec("ALTER TABLE quote_history ADD COLUMN category TEXT NOT NULL DEFAULT 'Reflection';");
  }
  if (!columnNames.has('favorite')) {
    db.exec('ALTER TABLE quote_history ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;');
  }
  if (!columnNames.has('normalized_key')) {
    db.exec('ALTER TABLE quote_history ADD COLUMN normalized_key TEXT;');
  }

  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_history_normalized_key ON quote_history(normalized_key);'
  );

  // Backfill normalized_key for any legacy rows
  const legacyRows = db
    .prepare('SELECT id, text, author FROM quote_history WHERE normalized_key IS NULL')
    .all() as Array<{ id: number; text: string; author: string }>;
  if (legacyRows.length > 0) {
    const updateKeyStmt = db.prepare('UPDATE quote_history SET normalized_key = ? WHERE id = ?');
    for (const row of legacyRows) {
      updateKeyStmt.run(normalizeQuoteKey(row.text, row.author), row.id);
    }
  }

  const findByKeyStmt = db.prepare(
    'SELECT id, text, author, category, favorite, fetched_at FROM quote_history WHERE normalized_key = ? LIMIT 1'
  );
  const findByIdStmt = db.prepare(
    'SELECT id, text, author, category, favorite, fetched_at FROM quote_history WHERE id = ? LIMIT 1'
  );
  const insertStmt = db.prepare(`
    INSERT INTO quote_history (text, author, category, favorite, fetched_at, normalized_key)
    VALUES (?, ?, ?, 0, ?, ?)
  `);
  const updateFavoriteStmt = db.prepare('UPDATE quote_history SET favorite = ? WHERE id = ?');
  const latestStmt = db.prepare(
    'SELECT id, text, author, category, favorite, fetched_at FROM quote_history ORDER BY fetched_at DESC, id DESC LIMIT 1'
  );

  return {
    insertQuoteIfUnique({ text, author, category, fetchedAt }) {
      const cleanText = text.trim().replace(/\s+/g, ' ');
      const cleanAuthor = author.trim().replace(/\s+/g, ' ') || 'Unknown';
      const key = normalizeQuoteKey(cleanText, cleanAuthor);

      const existing = findByKeyStmt.get(key) as SqlQuoteRow | undefined;
      if (existing) {
        return { quote: mapRow(existing), isDuplicate: true };
      }

      const resolvedCategory = category ?? categorizeQuote(cleanText, cleanAuthor);
      const timestamp = fetchedAt ?? new Date().toISOString();

      try {
        const result = insertStmt.run(cleanText, cleanAuthor, resolvedCategory, timestamp, key);
        const inserted = findByIdStmt.get(Number(result.lastInsertRowid)) as unknown as SqlQuoteRow;
        return { quote: mapRow(inserted), isDuplicate: false };
      } catch (err) {
        // Race-safe fallback if UNIQUE constraint fired concurrently
        const afterConflict = findByKeyStmt.get(key) as SqlQuoteRow | undefined;
        if (afterConflict) {
          return { quote: mapRow(afterConflict), isDuplicate: true };
        }
        throw err;
      }
    },

    getHistory(options = {}) {
      const view: HistoryViewMode = options.view === 'favorites' ? 'favorites' : 'all';
      const sort: HistorySortOrder =
        options.sort === 'oldest' || options.sort === 'author' ? options.sort : 'newest';
      const category = options.category && options.category !== 'All' ? options.category : 'All';
      const limit =
        typeof options.limit === 'number' && Number.isFinite(options.limit) && options.limit > 0
          ? Math.min(Math.floor(options.limit), 100)
          : 10;

      const whereClauses: string[] = [];
      const params: Array<string | number> = [];

      if (view === 'favorites') {
        whereClauses.push('favorite = 1');
      }
      if (category !== 'All') {
        whereClauses.push('category = ?');
        params.push(category);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
      const orderSql =
        sort === 'oldest'
          ? 'ORDER BY fetched_at ASC, id ASC'
          : sort === 'author'
            ? 'ORDER BY LOWER(author) ASC, id DESC'
            : 'ORDER BY fetched_at DESC, id DESC';

      const rows = db
        .prepare(
          `SELECT id, text, author, category, favorite, fetched_at
           FROM quote_history
           ${whereSql}
           ${orderSql}
           LIMIT ?`
        )
        .all(...params, limit) as unknown as SqlQuoteRow[];

      const countRow = db
        .prepare(
          `SELECT
            COUNT(*) as totalCount,
            COALESCE(SUM(CASE WHEN favorite = 1 THEN 1 ELSE 0 END), 0) as favoritesCount
           FROM quote_history`
        )
        .get() as { totalCount: number; favoritesCount: number };

      const catWhereSql = view === 'favorites' ? 'WHERE favorite = 1' : '';
      const catRows = db
        .prepare(`SELECT category, COUNT(*) as count FROM quote_history ${catWhereSql} GROUP BY category`)
        .all() as Array<{ category: string; count: number }>;

      const categoryCounts: Record<string, number> = {};
      for (const cat of QUOTE_CATEGORIES) {
        categoryCounts[cat] = 0;
      }
      for (const row of catRows) {
        categoryCounts[row.category] = Number(row.count);
      }

      const latest = latestStmt.get() as SqlQuoteRow | undefined;

      return {
        quotes: rows.map(mapRow),
        latestQuote: latest ? mapRow(latest) : null,
        totalCount: Number(countRow.totalCount),
        favoritesCount: Number(countRow.favoritesCount),
        categoryCounts,
      };
    },

    setFavorite(id, favorite) {
      const existing = findByIdStmt.get(id) as SqlQuoteRow | undefined;
      if (!existing) {
        return null;
      }
      updateFavoriteStmt.run(favorite ? 1 : 0, id);
      const updated = findByIdStmt.get(id) as unknown as SqlQuoteRow;
      return mapRow(updated);
    },

    getQuoteById(id) {
      const row = findByIdStmt.get(id) as SqlQuoteRow | undefined;
      return row ? mapRow(row) : null;
    },

    close() {
      db.close();
    },
  };
}
