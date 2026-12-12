import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categorizeQuote,
  filterAndSortQuotes,
  normalizeQuoteKey,
  parseUpstreamQuote,
  type QuoteRecord,
} from './quotes.ts';

test('normalizeQuoteKey normalizes casing and whitespace', () => {
  const k1 = normalizeQuoteKey('  Stay   hungry,  stay foolish. ', ' Steve Jobs ');
  const k2 = normalizeQuoteKey('stay hungry, stay foolish.', 'steve jobs');
  assert.equal(k1, k2);
});

test('categorizeQuote assigns meaningful categories from content and author hints', () => {
  assert.equal(
    categorizeQuote('Courage is not the absence of fear, but triumph over adversity.', 'Nelson Mandela'),
    'Resilience'
  );
  assert.equal(
    categorizeQuote('Imagination is the beginning of creation and art.', 'George Bernard Shaw'),
    'Creativity'
  );
  assert.equal(
    categorizeQuote('Examine your own mind and reason before judging virtue.', 'Seneca'),
    'Philosophy'
  );
});

test('parseUpstreamQuote handles DummyJSON payload and rejects invalid payloads', () => {
  const valid = parseUpstreamQuote({
    id: 42,
    quote: '  Knowledge speaks, but wisdom listens. ',
    author: 'Jimi Hendrix',
  });
  assert.deepEqual(valid, {
    text: 'Knowledge speaks, but wisdom listens.',
    author: 'Jimi Hendrix',
    category: undefined,
  });

  assert.equal(parseUpstreamQuote(null), null);
  assert.equal(parseUpstreamQuote({ quote: '   ', author: 'Someone' }), null);
});

test('filterAndSortQuotes filters favorites, categories, and sorts accurately', () => {
  const sample: QuoteRecord[] = [
    {
      id: 1,
      text: 'Quote A',
      author: 'Zeno',
      category: 'Philosophy',
      favorite: false,
      fetched_at: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 2,
      text: 'Quote B',
      author: 'Aristotle',
      category: 'Philosophy',
      favorite: true,
      fetched_at: '2026-12-11T10:00:00.000Z',
    },
    {
      id: 3,
      text: 'Quote C',
      author: 'Maya Angelou',
      category: 'Resilience',
      favorite: true,
      fetched_at: '2026-12-11T12:00:00.000Z',
    },
  ];

  const favs = filterAndSortQuotes(sample, {
    view: 'favorites',
    category: 'All',
    sort: 'newest',
  });
  assert.deepEqual(
    favs.map((q) => q.id),
    [3, 2]
  );

  const philByAuthor = filterAndSortQuotes(sample, {
    view: 'all',
    category: 'Philosophy',
    sort: 'author',
  });
  assert.deepEqual(
    philByAuthor.map((q) => q.author),
    ['Aristotle', 'Zeno']
  );
});
