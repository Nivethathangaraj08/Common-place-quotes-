export const QUOTE_CATEGORIES = [
  'Wisdom',
  'Philosophy',
  'Resilience',
  'Creativity',
  'Leadership',
  'Life',
  'Reflection',
] as const;

export type QuoteCategory = (typeof QUOTE_CATEGORIES)[number];

export type HistoryViewMode = 'all' | 'favorites';
export type HistorySortOrder = 'newest' | 'oldest' | 'author';

export interface QuoteRecord {
  id: number;
  text: string;
  author: string;
  category: QuoteCategory;
  favorite: boolean;
  fetched_at: string;
}

export interface HistoryPayload {
  quotes: QuoteRecord[];
  latestQuote: QuoteRecord | null;
  totalCount: number;
  favoritesCount: number;
  categoryCounts: Record<string, number>;
}

export interface FetchQuotePayload {
  quote: QuoteRecord;
  isDuplicate: boolean;
  message?: string;
}

const CATEGORY_KEYWORDS: Array<{ category: QuoteCategory; keywords: string[] }> = [
  {
    category: 'Resilience',
    keywords: [
      'courage',
      'fear',
      'strength',
      'fail',
      'failure',
      'adversity',
      'overcome',
      'persevere',
      'struggle',
      'endure',
      'fall',
      'rise',
      'brave',
      'hardship',
      'storm',
      'obstacle',
      'patience',
      'strong',
    ],
  },
  {
    category: 'Creativity',
    keywords: [
      'art',
      'artist',
      'create',
      'creativity',
      'imagination',
      'imagine',
      'dream',
      'music',
      'poetry',
      'poem',
      'beauty',
      'paint',
      'write',
      'book',
      'story',
      'invent',
      'design',
      'curiosity',
    ],
  },
  {
    category: 'Leadership',
    keywords: [
      'lead',
      'leader',
      'leadership',
      'success',
      'achieve',
      'action',
      'work',
      'discipline',
      'goal',
      'vision',
      'serve',
      'service',
      'responsibility',
      'character',
      'excellence',
      'effort',
      'power',
    ],
  },
  {
    category: 'Philosophy',
    keywords: [
      'truth',
      'reason',
      'mind',
      'soul',
      'existence',
      'thought',
      'think',
      'virtue',
      'justice',
      'freedom',
      'nature',
      'universe',
      'logic',
      'ethics',
      'reality',
      'being',
      'silence',
    ],
  },
  {
    category: 'Wisdom',
    keywords: [
      'wise',
      'wisdom',
      'know',
      'knowledge',
      'learn',
      'learning',
      'understand',
      'understanding',
      'experience',
      'listen',
      'mistake',
      'fool',
      'teacher',
      'truth',
      'humble',
      'humility',
    ],
  },
  {
    category: 'Life',
    keywords: [
      'life',
      'live',
      'living',
      'love',
      'heart',
      'happy',
      'happiness',
      'joy',
      'friend',
      'friendship',
      'time',
      'moment',
      'day',
      'world',
      'kindness',
      'peace',
      'hope',
    ],
  },
];

const AUTHOR_HINTS: Record<string, QuoteCategory> = {
  aristotle: 'Philosophy',
  plato: 'Philosophy',
  socrates: 'Philosophy',
  seneca: 'Philosophy',
  'marcus aurelius': 'Philosophy',
  epictetus: 'Philosophy',
  nietzsche: 'Philosophy',
  kant: 'Philosophy',
  confucius: 'Wisdom',
  'lao tzu': 'Wisdom',
  rumi: 'Reflection',
  'maya angelou': 'Resilience',
  'nelson mandela': 'Resilience',
  'winston churchill': 'Leadership',
  'abraham lincoln': 'Leadership',
  'albert einstein': 'Creativity',
  'pablo picasso': 'Creativity',
  'oscar wilde': 'Creativity',
  'mark twain': 'Wisdom',
};

export function normalizeQuoteKey(text: string, author: string): string {
  const cleanText = text.trim().replace(/\s+/g, ' ').toLowerCase();
  const cleanAuthor = author.trim().replace(/\s+/g, ' ').toLowerCase();
  return `${cleanText}::${cleanAuthor}`;
}

export function isValidCategory(value: string): value is QuoteCategory {
  return (QUOTE_CATEGORIES as readonly string[]).includes(value);
}

export function categorizeQuote(text: string, author = ''): QuoteCategory {
  const lowerText = text.toLowerCase();
  const words = lowerText.replace(/[^a-z0-9\s']/g, ' ').split(/\s+/);
  const wordSet = new Set(words);

  let bestCategory: QuoteCategory | null = null;
  let bestScore = 0;

  for (const entry of CATEGORY_KEYWORDS) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (wordSet.has(kw)) {
        score += 2;
      } else if (lowerText.includes(kw)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = entry.category;
    }
  }

  if (bestCategory && bestScore > 0) {
    return bestCategory;
  }

  const normalizedAuthor = author.trim().toLowerCase();
  for (const [knownAuthor, category] of Object.entries(AUTHOR_HINTS)) {
    if (normalizedAuthor.includes(knownAuthor)) {
      return category;
    }
  }

  return 'Reflection';
}

export function parseUpstreamQuote(
  payload: unknown
): { text: string; author: string; category?: QuoteCategory } | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const rawText =
    typeof record.quote === 'string'
      ? record.quote
      : typeof record.content === 'string'
        ? record.content
        : typeof record.text === 'string'
          ? record.text
          : '';

  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) {
    return null;
  }

  const rawAuthor = typeof record.author === 'string' ? record.author.trim().replace(/\s+/g, ' ') : '';
  const author = rawAuthor || 'Unknown';

  let category: QuoteCategory | undefined;
  if (typeof record.category === 'string' && isValidCategory(record.category.trim())) {
    category = record.category.trim() as QuoteCategory;
  }

  return { text, author, category };
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function filterAndSortQuotes(
  quotes: QuoteRecord[],
  options: {
    view: HistoryViewMode;
    category: string;
    sort: HistorySortOrder;
    limit?: number;
  }
): QuoteRecord[] {
  const filtered = quotes.filter((q) => {
    if (options.view === 'favorites' && !q.favorite) {
      return false;
    }
    if (options.category && options.category !== 'All' && q.category !== options.category) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (options.sort === 'author') {
      const cmp = a.author.localeCompare(b.author, undefined, { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return b.id - a.id;
    }
    const timeDiff = new Date(a.fetched_at).getTime() - new Date(b.fetched_at).getTime();
    if (options.sort === 'oldest') {
      return timeDiff !== 0 ? timeDiff : a.id - b.id;
    }
    return timeDiff !== 0 ? -timeDiff : b.id - a.id;
  });

  if (typeof options.limit === 'number' && options.limit > 0) {
    return sorted.slice(0, options.limit);
  }
  return sorted;
}
