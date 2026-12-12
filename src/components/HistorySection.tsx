import { ArrowUpDown, Bookmark } from 'lucide-react';
import {
  QUOTE_CATEGORIES,
  type HistorySortOrder,
  type HistoryViewMode,
  type QuoteRecord,
} from '../lib/quotes';
import { QuoteRow } from './QuoteRow';

interface HistorySectionProps {
  quotes: QuoteRecord[];
  featuredQuoteId: number | null;
  view: HistoryViewMode;
  selectedCategory: string;
  sort: HistorySortOrder;
  limit: number;
  totalCount: number;
  favoritesCount: number;
  categoryCounts: Record<string, number>;
  isLoading: boolean;
  onViewChange: (view: HistoryViewMode) => void;
  onCategoryChange: (category: string) => void;
  onSortChange: (sort: HistorySortOrder) => void;
  onLimitChange: (limit: number) => void;
  onSelectQuote: (quote: QuoteRecord) => void;
  onToggleFavorite: (quote: QuoteRecord) => void;
}

export function HistorySection({
  quotes,
  featuredQuoteId,
  view,
  selectedCategory,
  sort,
  limit,
  totalCount,
  favoritesCount,
  categoryCounts,
  isLoading,
  onViewChange,
  onCategoryChange,
  onSortChange,
  onLimitChange,
  onSelectQuote,
  onToggleFavorite,
}: HistorySectionProps) {
  const allCountInView =
    view === 'favorites' ? favoritesCount : totalCount;

  const canExpandLimit = view === 'all' && selectedCategory === 'All' && totalCount > 10;

  return (
    <section
      id="archive-history"
      aria-labelledby="archive-history-heading"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      {/* Header & View Switcher */}
      <div className="flex flex-col gap-5 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="archive-history-heading"
            className="font-serif text-2xl font-medium tracking-tight text-zinc-950 sm:text-3xl"
          >
            {view === 'favorites' ? 'Bookmarked Favorites' : 'Quote History'}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600 tabular-nums">
            {view === 'favorites' ? (
              <span>
                Showing {quotes.length} of {favoritesCount} bookmarked{' '}
                {favoritesCount === 1 ? 'quote' : 'quotes'}
              </span>
            ) : (
              <span>
                Showing {quotes.length} of {totalCount} saved{' '}
                {totalCount === 1 ? 'quote' : 'quotes'}
                {limit === 10 && totalCount > 10 ? ' (latest 10)' : ''}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Archive view filter"
            className="inline-flex rounded-md border border-zinc-200 bg-zinc-100 p-1"
          >
            <button
              type="button"
              onClick={() => onViewChange('all')}
              aria-pressed={view === 'all'}
              className={`min-h-[36px] rounded px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                view === 'all'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              All History ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => onViewChange('favorites')}
              aria-pressed={view === 'favorites'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                view === 'favorites'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Favorites ({favoritesCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filtering & Sorting Bar */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter quotes by category"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            onClick={() => onCategoryChange('All')}
            aria-pressed={selectedCategory === 'All'}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              selectedCategory === 'All'
                ? 'bg-[#1E3A8A] text-white'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            All ({allCountInView})
          </button>

          {QUOTE_CATEGORIES.map((category) => {
            const count = categoryCounts[category] ?? 0;
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onCategoryChange(category)}
                aria-pressed={active}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                  active
                    ? 'bg-[#1E3A8A] text-white'
                    : count === 0
                      ? 'border border-zinc-200 bg-white text-zinc-400 hover:border-zinc-300 hover:text-zinc-700'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {canExpandLimit && (
            <button
              type="button"
              onClick={() => onLimitChange(limit === 10 ? 50 : 10)}
              className="min-h-[36px] rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {limit === 10 ? `Show all (${totalCount})` : 'Show latest 10'}
            </button>
          )}

          <div className="flex items-center gap-2">
            <label
              htmlFor="history-sort-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 whitespace-nowrap"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>Sort by</span>
            </label>
            <select
              id="history-sort-select"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as HistorySortOrder)}
              className="min-h-[36px] rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="author">Author (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="mt-6 overflow-hidden rounded-md border border-zinc-200 bg-white">
        {isLoading && quotes.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            Loading archive entries...
          </div>
        ) : quotes.length === 0 ? (
          <div className="px-6 py-12 text-center" data-testid="empty-history-state">
            <p className="font-serif text-lg font-medium text-zinc-900">
              {view === 'favorites'
                ? 'No bookmarked quotes match this view yet.'
                : selectedCategory !== 'All'
                  ? `No saved quotes in ${selectedCategory} yet.`
                  : 'Your history table is empty.'}
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              {view === 'favorites'
                ? 'Click the bookmark icon on any quote to save it to your favorites.'
                : selectedCategory !== 'All'
                  ? 'Select "All" categories or fetch a new quote to populate this topic.'
                  : 'Use the New Quote button above to fetch and store your first quote.'}
            </p>
            {(view === 'favorites' || selectedCategory !== 'All') && (
              <div className="mt-5 flex justify-center gap-3">
                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onCategoryChange('All')}
                    className="min-h-[36px] rounded-md border border-zinc-300 bg-white px-4 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    Clear Category Filter
                  </button>
                )}
                {view === 'favorites' && (
                  <button
                    type="button"
                    onClick={() => onViewChange('all')}
                    className="min-h-[36px] rounded-md border border-zinc-300 bg-white px-4 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    View All History
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse text-left" data-testid="history-table">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th scope="col" className="py-3 pr-4 pl-4 sm:pl-6">
                  Quote
                </th>
                <th scope="col" className="hidden py-3 px-4 md:table-cell">
                  Author
                </th>
                <th scope="col" className="hidden py-3 px-4 lg:table-cell">
                  Category
                </th>
                <th scope="col" className="hidden py-3 px-4 sm:table-cell">
                  Fetched At
                </th>
                <th scope="col" className="py-3 pr-4 pl-2 text-right sm:pr-6">
                  Favorite
                </th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((quote) => (
                <QuoteRow
                  key={quote.id}
                  quote={quote}
                  isFeatured={quote.id === featuredQuoteId}
                  onSelectQuote={onSelectQuote}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
