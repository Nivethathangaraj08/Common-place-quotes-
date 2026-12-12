import { useCallback, useEffect, useState } from 'react';
import { FeaturedQuote } from './components/FeaturedQuote';
import { Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import type {
  FetchQuotePayload,
  HistoryPayload,
  HistorySortOrder,
  HistoryViewMode,
  QuoteRecord,
} from './lib/quotes';

export default function App() {
  const [featuredQuote, setFeaturedQuote] = useState<QuoteRecord | null>(null);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});

  const [view, setView] = useState<HistoryViewMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sort, setSort] = useState<HistorySortOrder>('newest');
  const [limit, setLimit] = useState<number>(10);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isFetchingNew, setIsFetchingNew] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (opts?: {
      view?: HistoryViewMode;
      category?: string;
      sort?: HistorySortOrder;
      limit?: number;
      preserveFeatured?: boolean;
    }) => {
      const targetView = opts?.view ?? view;
      const targetCategory = opts?.category ?? selectedCategory;
      const targetSort = opts?.sort ?? sort;
      const targetLimit = opts?.limit ?? (targetView === 'favorites' ? 50 : limit);

      setIsHistoryLoading(true);
      try {
        const params = new URLSearchParams({
          view: targetView,
          category: targetCategory,
          sort: targetSort,
          limit: String(targetLimit),
        });
        const response = await fetch(`/api/quotes/history?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Unable to load your saved quote archive.');
        }
        const data = (await response.json()) as HistoryPayload;
        setQuotes(data.quotes);
        setTotalCount(data.totalCount);
        setFavoritesCount(data.favoritesCount);
        setCategoryCounts(data.categoryCounts);

        if (!opts?.preserveFeatured) {
          setFeaturedQuote((prev) => {
            if (prev) {
              const refreshed =
                data.quotes.find((q) => q.id === prev.id) ??
                (data.latestQuote?.id === prev.id ? data.latestQuote : prev);
              return refreshed;
            }
            return data.latestQuote ?? data.quotes[0] ?? null;
          });
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to load your saved quote history right now.'
        );
      } finally {
        setIsInitialLoading(false);
        setIsHistoryLoading(false);
      }
    },
    [view, selectedCategory, sort, limit]
  );

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleFetchNewQuote = async () => {
    setIsFetchingNew(true);
    setErrorMessage(null);
    setNoticeMessage(null);

    try {
      const response = await fetch('/api/quotes/fetch', { method: 'POST' });
      const payload = (await response.json()) as Partial<FetchQuotePayload> & { error?: string };

      if (!response.ok || !payload.quote) {
        setErrorMessage(
          payload.error ??
            'The quote service is temporarily unavailable. Your saved history remains safe below.'
        );
        return;
      }

      setFeaturedQuote(payload.quote);
      if (payload.isDuplicate && payload.message) {
        setNoticeMessage(payload.message);
      }

      await loadHistory({ preserveFeatured: true });
    } catch {
      setErrorMessage(
        'Could not connect to the backend quote service. Please verify your connection and try again.'
      );
    } finally {
      setIsFetchingNew(false);
    }
  };

  const handleToggleFavorite = async (quote: QuoteRecord) => {
    const nextFavorite = !quote.favorite;

    // Optimistic update for responsive UI feedback
    setQuotes((prev) => {
      const updated = prev.map((q) => (q.id === quote.id ? { ...q, favorite: nextFavorite } : q));
      return view === 'favorites' && !nextFavorite
        ? updated.filter((q) => q.id !== quote.id)
        : updated;
    });
    setFeaturedQuote((prev) =>
      prev && prev.id === quote.id ? { ...prev, favorite: nextFavorite } : prev
    );
    setFavoritesCount((prev) => Math.max(0, prev + (nextFavorite ? 1 : -1)));

    try {
      const response = await fetch(`/api/quotes/${quote.id}/favorite`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorite: nextFavorite }),
      });

      if (!response.ok) {
        throw new Error('Failed to update bookmark state.');
      }

      await loadHistory({ preserveFeatured: true });
    } catch {
      // Revert optimistic state on error
      setErrorMessage('Could not update bookmark state in SQLite. Please try again.');
      await loadHistory({ preserveFeatured: true });
    }
  };

  const handleViewChange = (nextView: HistoryViewMode) => {
    setView(nextView);
    setSelectedCategory('All');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex flex-col">
      <Header
        activeView={view}
        favoritesCount={favoritesCount}
        isFetching={isFetchingNew}
        onSelectView={handleViewChange}
        onFetchNewQuote={handleFetchNewQuote}
      />

      <main className="flex-1">
        <FeaturedQuote
          quote={featuredQuote}
          isInitialLoading={isInitialLoading}
          isFetching={isFetchingNew}
          errorMessage={errorMessage}
          noticeMessage={noticeMessage}
          onFetchNewQuote={handleFetchNewQuote}
          onToggleFavorite={handleToggleFavorite}
          onDismissError={() => setErrorMessage(null)}
          onDismissNotice={() => setNoticeMessage(null)}
        />

        <HistorySection
          quotes={quotes}
          featuredQuoteId={featuredQuote?.id ?? null}
          view={view}
          selectedCategory={selectedCategory}
          sort={sort}
          limit={limit}
          totalCount={totalCount}
          favoritesCount={favoritesCount}
          categoryCounts={categoryCounts}
          isLoading={isHistoryLoading}
          onViewChange={handleViewChange}
          onCategoryChange={setSelectedCategory}
          onSortChange={setSort}
          onLimitChange={setLimit}
          onSelectQuote={(q) => {
            setFeaturedQuote(q);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleFavorite={handleToggleFavorite}
        />
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Commonplace Quote Archive</span>
          <span>Server-side quote retrieval via DummyJSON · Persistent SQLite storage</span>
        </div>
      </footer>
    </div>
  );
}
