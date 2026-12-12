# Commonplace — Quote Generator with History

A full-stack quote generator and personal archive that fetches random quotes from the [DummyJSON Quotes API](https://dummyjson.com/quotes/random) on the backend with a timeout, deduplicates and categorizes every quote, and stores the history in a persistent SQLite database.

![Commonplace Quote Archive](docs/screenshot.png)

## Features

- **Server-Side Quote Fetching**: Fetches random quotes via the Express backend (`POST /api/quotes/fetch`) with a 5-second request timeout (`AbortSignal.timeout(5000)`)—never directly from the browser.
- **Persistent SQLite History**: Stores `id`, `text`, `author`, `category`, `favorite` (boolean `0`/`1`), `fetched_at`, and `normalized_key` in `data/quotes.db` so history survives server restarts.
- **Duplicate Prevention**: Enforces uniqueness via normalized quote keys (`normalized_key TEXT UNIQUE`), ensuring the same quote is never saved twice.
- **Last 10 History & Favorites View**: Displays the featured quote and the latest 10 saved entries by default, with a bookmark button per quote and a dedicated **Favorites** view.
- **Category Filtering & Sorting**: Automatically classifies quotes into literary categories (`Wisdom`, `Philosophy`, `Resilience`, `Creativity`, `Leadership`, `Life`, `Reflection`) and lets users filter by category and sort by newest, oldest, or author.
- **Graceful Error Handling**: If the external API times out or fails, the UI displays a friendly inline alert with a retry option while keeping all saved history usable.

## Tech Stack

- **Backend**: Node.js (`v22+`), Express, built-in `node:sqlite` (`DatabaseSync`)
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Dev**: Vite, `tsx`

## Setup & Run Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server** (serves both the Express API and Vite frontend on port `3000`):
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Run unit & integration tests**:
   ```bash
   npx tsx --test src/lib/quotes.test.ts src/server/quoteService.test.ts
   ```

4. **Build and run in production**:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## API Endpoints

- `GET /api/quotes/history` — Query saved history (`view=all|favorites`, `category`, `sort=newest|oldest|author`, `limit`).
- `POST /api/quotes/fetch` — Fetch a random quote from DummyJSON with a 5s timeout, categorize it, and save to SQLite if not already present.
- `PATCH /api/quotes/:id/favorite` — Toggle the `favorite` boolean column (`{ "favorite": true | false }`).

## SQLite Schema

```sql
CREATE TABLE IF NOT EXISTS quote_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Reflection',
  favorite INTEGER NOT NULL DEFAULT 0,
  fetched_at TEXT NOT NULL,
  normalized_key TEXT UNIQUE
);
```
