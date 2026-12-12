import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createQuoteDatabase } from './db.ts';
import { UpstreamQuoteError, fetchAndSaveRandomQuote } from './quoteService.ts';
import { createApiApp } from './app.ts';

test('SQLite prevents duplicate quotes and survives restart on disk', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quote-archive-test-'));
  const dbFile = path.join(tmpDir, 'quotes.db');

  try {
    const db1 = createQuoteDatabase(dbFile);
    const first = db1.insertQuoteIfUnique({
      text: 'The unexamined life is not worth living.',
      author: 'Socrates',
      fetchedAt: '2026-12-11T10:00:00.000Z',
    });
    assert.equal(first.isDuplicate, false);
    assert.equal(first.quote.favorite, false);

    // Attempt duplicate insert with differing whitespace and case
    const dup = db1.insertQuoteIfUnique({
      text: '  the unexamined life is not worth living. ',
      author: 'socrates',
    });
    assert.equal(dup.isDuplicate, true);
    assert.equal(dup.quote.id, first.quote.id);

    // Toggle favorite
    const starred = db1.setFavorite(first.quote.id, true);
    assert.equal(starred?.favorite, true);
    db1.close();

    // Reopen database (simulates server restart)
    const db2 = createQuoteDatabase(dbFile);
    const history = db2.getHistory({ view: 'all', limit: 10 });
    assert.equal(history.totalCount, 1);
    assert.equal(history.favoritesCount, 1);
    assert.equal(history.quotes[0].text, 'The unexamined life is not worth living.');
    assert.equal(history.quotes[0].favorite, true);
    db2.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('SQLite returns last 10 quotes by default and supports category + favorites queries', () => {
  const db = createQuoteDatabase(':memory:');
  try {
    for (let i = 1; i <= 14; i++) {
      const { quote } = db.insertQuoteIfUnique({
        text: `Wisdom quote number ${i} about learning and knowledge`,
        author: `Author ${String(i).padStart(2, '0')}`,
        category: i % 2 === 0 ? 'Wisdom' : 'Resilience',
        fetchedAt: new Date(Date.UTC(2026, 11, 1, 10, i, 0)).toISOString(),
      });
      if (i >= 12) {
        db.setFavorite(quote.id, true);
      }
    }

    const latestTen = db.getHistory({ view: 'all', limit: 10 });
    assert.equal(latestTen.quotes.length, 10);
    assert.equal(latestTen.totalCount, 14);
    assert.equal(latestTen.favoritesCount, 3);
    assert.equal(latestTen.quotes[0].author, 'Author 14');

    const favOnly = db.getHistory({ view: 'favorites', category: 'Wisdom', limit: 10 });
    assert.equal(favOnly.quotes.length, 2);
    assert.ok(favOnly.quotes.every((q) => q.favorite && q.category === 'Wisdom'));
  } finally {
    db.close();
  }
});

test('fetchAndSaveRandomQuote handles upstream failures and duplicate responses cleanly', async () => {
  const db = createQuoteDatabase(':memory:');
  try {
    const failingFetch: typeof fetch = async () => {
      throw new Error('Network unreachable');
    };

    await assert.rejects(
      () => fetchAndSaveRandomQuote(db, { fetchImpl: failingFetch }),
      (err: unknown) => {
        assert.ok(err instanceof UpstreamQuoteError);
        assert.match(err.message, /Unable to reach the quote service/i);
        return true;
      }
    );

    const okFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          id: 99,
          quote: 'Courage is grace under pressure.',
          author: 'Ernest Hemingway',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );

    const first = await fetchAndSaveRandomQuote(db, { fetchImpl: okFetch });
    assert.equal(first.isDuplicate, false);
    assert.equal(first.quote.category, 'Resilience');

    const second = await fetchAndSaveRandomQuote(db, { fetchImpl: okFetch });
    assert.equal(second.isDuplicate, true);
    assert.equal(db.getHistory().totalCount, 1);
  } finally {
    db.close();
  }
});

test('Express API handles fetch, history, favorite toggle, and upstream error gracefully', async () => {
  const db = createQuoteDatabase(':memory:');
  let shouldFail = false;

  const mockFetch: typeof fetch = async () => {
    if (shouldFail) {
      return new Response('Upstream error', { status: 503 });
    }
    return new Response(
      JSON.stringify({
        id: 1,
        quote: 'Happiness depends upon ourselves.',
        author: 'Aristotle',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const app = createApiApp(db, { fetchQuoteOptions: { fetchImpl: mockFetch } });
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Successful fetch
    const fetchRes = await fetch(`${baseUrl}/api/quotes/fetch`, { method: 'POST' });
    assert.equal(fetchRes.status, 201);
    const fetched = (await fetchRes.json()) as { quote: { id: number }; isDuplicate: boolean };
    assert.equal(fetched.isDuplicate, false);

    // 2. Toggle favorite
    const favRes = await fetch(`${baseUrl}/api/quotes/${fetched.quote.id}/favorite`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorite: true }),
    });
    assert.equal(favRes.status, 200);
    const favData = (await favRes.json()) as { quote: { favorite: boolean } };
    assert.equal(favData.quote.favorite, true);

    // 3. Upstream failure returns 502 friendly message while history remains intact
    shouldFail = true;
    const failRes = await fetch(`${baseUrl}/api/quotes/fetch`, { method: 'POST' });
    assert.equal(failRes.status, 502);
    const failJson = (await failRes.json()) as { error: string };
    assert.match(failJson.error, /unexpected status/i);

    const historyRes = await fetch(`${baseUrl}/api/quotes/history?view=favorites`);
    assert.equal(historyRes.status, 200);
    const historyJson = (await historyRes.json()) as { quotes: Array<{ text: string }> };
    assert.equal(historyJson.quotes.length, 1);
    assert.equal(historyJson.quotes[0].text, 'Happiness depends upon ourselves.');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  }
});
