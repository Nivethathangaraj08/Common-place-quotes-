import { RefreshCw } from 'lucide-react';
import type { HistoryViewMode } from '../lib/quotes';

interface HeaderProps {
  activeView: HistoryViewMode;
  favoritesCount: number;
  isFetching: boolean;
  onSelectView: (view: HistoryViewMode) => void;
  onFetchNewQuote: () => void;
}

export function Header({
  activeView,
  favoritesCount,
  isFetching,
  onSelectView,
  onFetchNewQuote,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#featured-quote"
          className="font-serif text-xl font-semibold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          Commonplace
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
        >
          <a
            href="#featured-quote"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
          >
            Current Quote
          </a>
          <a
            href="#archive-history"
            onClick={() => onSelectView('all')}
            className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
              activeView === 'all' ? 'text-zinc-950 underline underline-offset-8 decoration-[#1E3A8A] decoration-2' : ''
            }`}
          >
            Recent History
          </a>
          <a
            href="#archive-history"
            onClick={() => onSelectView('favorites')}
            className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
              activeView === 'favorites'
                ? 'text-zinc-950 underline underline-offset-8 decoration-[#1E3A8A] decoration-2'
                : ''
            }`}
          >
            Favorites ({favoritesCount})
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onFetchNewQuote}
            disabled={isFetching}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isFetching ? 'Fetching...' : 'New Quote'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
