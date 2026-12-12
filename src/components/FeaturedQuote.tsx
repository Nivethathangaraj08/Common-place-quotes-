import { useState } from 'react';
import { AlertCircle, Bookmark, Check, Copy, RefreshCw, X } from 'lucide-react';
import { formatTimestamp, type QuoteRecord } from '../lib/quotes';

interface FeaturedQuoteProps {
  quote: QuoteRecord | null;
  isInitialLoading: boolean;
  isFetching: boolean;
  errorMessage: string | null;
  noticeMessage: string | null;
  onFetchNewQuote: () => void;
  onToggleFavorite: (quote: QuoteRecord) => void;
  onDismissError: () => void;
  onDismissNotice: () => void;
}

export function FeaturedQuote({
  quote,
  isInitialLoading,
  isFetching,
  errorMessage,
  noticeMessage,
  onFetchNewQuote,
  onToggleFavorite,
  onDismissError,
  onDismissNotice,
}: FeaturedQuoteProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!quote) return;
    try {
      await navigator.clipboard.writeText(`"${quote.text}" — ${quote.author}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently
    }
  };

  return (
    <section
      id="featured-quote"
      aria-labelledby="featured-quote-heading"
      className="border-b border-zinc-200 bg-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <h1 id="featured-quote-heading" className="sr-only">
          Featured Literary Quote
        </h1>

        {errorMessage && (
          <div
            role="alert"
            className="mb-8 flex flex-wrap items-start justify-between gap-4 rounded-md border border-amber-300 bg-amber-50/80 px-4 py-3 text-sm text-amber-950"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <div>
                <p className="font-medium text-amber-950">Quote service unavailable</p>
                <p className="mt-0.5 text-amber-900">{errorMessage}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onFetchNewQuote}
                disabled={isFetching}
                className="min-h-[36px] rounded border border-amber-400 bg-white px-3 py-1.5 text-xs font-medium text-amber-950 whitespace-nowrap transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onDismissError}
                aria-label="Dismiss error message"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {noticeMessage && !errorMessage && (
          <div
            role="status"
            className="mb-8 flex items-center justify-between gap-4 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm text-zinc-700"
          >
            <p>{noticeMessage}</p>
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Dismiss notice"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {isInitialLoading ? (
          <div className="max-w-3xl space-y-5 py-4" aria-busy="true" aria-label="Loading quote archive">
            <div className="h-4 w-48 animate-pulse rounded bg-zinc-200" />
            <div className="h-10 w-full animate-pulse rounded bg-zinc-200" />
            <div className="h-10 w-4/5 animate-pulse rounded bg-zinc-200" />
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200" />
          </div>
        ) : quote ? (
          <article aria-live="polite" data-testid="featured-quote-card">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-[0.14em] text-zinc-500 uppercase">
              <span>Current Selection</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#1E3A8A]">{quote.category}</span>
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <time dateTime={quote.fetched_at} className="font-mono normal-case tracking-normal tabular-nums">
                  {formatTimestamp(quote.fetched_at)}
                </time>
              </span>
            </div>

            <blockquote className="mt-6 max-w-3xl">
              <p
                className="font-serif text-3xl font-medium leading-[1.28] text-zinc-950 sm:text-4xl lg:text-[2.65rem]"
                style={{ textWrap: 'balance' }}
              >
                “{quote.text}”
              </p>
              <footer className="mt-6 text-base font-medium text-zinc-700 sm:text-lg">
                — {quote.author}
              </footer>
            </blockquote>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(quote)}
                  aria-pressed={quote.favorite}
                  aria-label={
                    quote.favorite
                      ? `Remove quote by ${quote.author} from favorites`
                      : `Bookmark quote by ${quote.author}`
                  }
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                    quote.favorite
                      ? 'border-[#1E3A8A] bg-[#1E3A8A]/8 text-[#1E3A8A]'
                      : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50'
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${quote.favorite ? 'fill-[#1E3A8A] text-[#1E3A8A]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{quote.favorite ? 'Bookmarked' : 'Bookmark'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 whitespace-nowrap transition-colors duration-150 hover:border-zinc-400 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Quote</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onFetchNewQuote}
                  disabled={isFetching}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 whitespace-nowrap transition-colors duration-150 hover:border-zinc-400 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{isFetching ? 'Fetching...' : 'Fetch Another'}</span>
                </button>
              </div>

              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                Archive #{quote.id}
              </span>
            </div>
          </article>
        ) : (
          <div className="max-w-2xl py-4" data-testid="empty-featured-quote">
            <p className="text-xs font-medium tracking-[0.14em] text-zinc-500 uppercase">
              Commonplace Archive
            </p>
            <h2
              className="mt-4 font-serif text-3xl font-medium leading-tight text-zinc-950 sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Collect memorable words, preserved across every session.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-600">
              Your archive has no saved entries yet. Fetch your first random quote from the server to
              store it permanently in SQLite.
            </p>
            <div className="mt-7">
              <button
                type="button"
                onClick={onFetchNewQuote}
                disabled={isFetching}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isFetching ? 'Fetching First Quote...' : 'Fetch First Quote'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
