import express, { type Express } from 'express';
import {
  isValidCategory,
  type HistorySortOrder,
  type HistoryViewMode,
} from '../lib/quotes.ts';
import type { QuoteDatabase } from './db.ts';
import {
  UpstreamQuoteError,
  fetchAndSaveRandomQuote,
  type FetchQuoteOptions,
} from './quoteService.ts';

export interface AppServerOptions {
  fetchQuoteOptions?: FetchQuoteOptions;
}

export function createApiApp(db: QuoteDatabase, options: AppServerOptions = {}): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/quotes/history', (req, res) => {
    try {
      const viewParam = typeof req.query.view === 'string' ? req.query.view : 'all';
      const view: HistoryViewMode = viewParam === 'favorites' ? 'favorites' : 'all';

      const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
      const sort: HistorySortOrder =
        sortParam === 'oldest' || sortParam === 'author' ? sortParam : 'newest';

      const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : 'All';
      const category =
        categoryParam === 'All' || isValidCategory(categoryParam) ? categoryParam : 'All';

      const rawLimit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 10;
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;

      const payload = db.getHistory({ view, category, sort, limit });
      res.json(payload);
    } catch {
      res.status(500).json({
        error: 'Could not read your quote archive right now. Please refresh the page.',
      });
    }
  });

  app.post('/api/quotes/fetch', async (_req, res) => {
    try {
      const result = await fetchAndSaveRandomQuote(db, options.fetchQuoteOptions);
      res.status(result.isDuplicate ? 200 : 201).json(result);
    } catch (err) {
      if (err instanceof UpstreamQuoteError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: 'UPSTREAM_UNAVAILABLE',
        });
        return;
      }
      res.status(500).json({
        error: 'An unexpected error occurred while fetching a quote. Your archive is safe.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  app.patch('/api/quotes/:id/favorite', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quote identifier.' });
      return;
    }

    const body = req.body as { favorite?: unknown } | undefined;
    if (!body || typeof body.favorite !== 'boolean') {
      res.status(400).json({ error: 'Request body must include a boolean "favorite" field.' });
      return;
    }

    const updated = db.setFavorite(id, body.favorite);
    if (!updated) {
      res.status(404).json({ error: 'Quote not found in archive.' });
      return;
    }

    res.json({ quote: updated });
  });

  return app;
}
