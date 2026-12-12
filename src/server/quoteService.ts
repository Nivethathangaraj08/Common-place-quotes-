import {
  parseUpstreamQuote,
  type FetchQuotePayload,
} from '../lib/quotes.ts';
import type { QuoteDatabase } from './db.ts';

export const DEFAULT_QUOTE_API_URL = 'https://dummyjson.com/quotes/random';
export const DEFAULT_TIMEOUT_MS = 5000;

export class UpstreamQuoteError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'UpstreamQuoteError';
    this.statusCode = statusCode;
  }
}

export interface FetchQuoteOptions {
  apiUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export async function fetchAndSaveRandomQuote(
  db: QuoteDatabase,
  options: FetchQuoteOptions = {}
): Promise<FetchQuotePayload> {
  const apiUrl = options.apiUrl ?? DEFAULT_QUOTE_API_URL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError');
    throw new UpstreamQuoteError(
      isTimeout
        ? 'The quote service took too long to respond. Please try again in a moment — your saved history is intact.'
        : 'Unable to reach the quote service right now. Your saved history remains available below.',
      isTimeout ? 504 : 502
    );
  }

  if (!response.ok) {
    throw new UpstreamQuoteError(
      `The quote service returned an unexpected status (${response.status}). Please try again shortly.`,
      502
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new UpstreamQuoteError(
      'Received an unreadable response from the quote service. Your saved history is unchanged.',
      502
    );
  }

  const parsed = parseUpstreamQuote(rawJson);
  if (!parsed) {
    throw new UpstreamQuoteError(
      'The quote service returned an incomplete quote entry. Please try fetching another quote.',
      502
    );
  }

  const { quote, isDuplicate } = db.insertQuoteIfUnique({
    text: parsed.text,
    author: parsed.author,
    category: parsed.category,
  });

  if (isDuplicate) {
    return {
      quote,
      isDuplicate: true,
      message: 'This quote is already in your archive — no duplicate entry was saved.',
    };
  }

  return {
    quote,
    isDuplicate: false,
  };
}
