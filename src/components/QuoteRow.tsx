import { Bookmark } from 'lucide-react';
import { formatTimestamp, type QuoteRecord } from '../lib/quotes';

interface QuoteRowProps {
  quote: QuoteRecord;
  isFeatured: boolean;
  onSelectQuote: (quote: QuoteRecord) => void;
  onToggleFavorite: (quote: QuoteRecord) => void;
}

export function QuoteRow({
  quote,
  isFeatured,
  onSelectQuote,
  onToggleFavorite,
}: QuoteRowProps) {
  return (
    <tr
      data-testid="history-row"
      className={`border-b border-zinc-200 transition-colors duration-150 hover:bg-zinc-50/90 ${
        isFeatured ? 'bg-[#1E3A8A]/[0.03]' : 'bg-white'
      }`}
    >
      <td className="py-4 pr-4 pl-4 align-top sm:pl-6">
        <button
          type="button"
          onClick={() => onSelectQuote(quote)}
          className="text-left font-serif text-base leading-relaxed text-zinc-900 transition-colors hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          “{quote.text}”
        </button>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 md:hidden">
          <span className="font-medium text-zinc-700">{quote.author}</span>
          <span aria-hidden="true">·</span>
          <span>{quote.category}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={quote.fetched_at} className="font-mono tabular-nums">
            {formatTimestamp(quote.fetched_at)}
          </time>
        </div>
      </td>

      <td className="hidden py-4 px-4 align-top text-sm font-medium text-zinc-700 md:table-cell whitespace-nowrap">
        {quote.author}
      </td>

      <td className="hidden py-4 px-4 align-top text-sm text-zinc-600 lg:table-cell whitespace-nowrap">
        {quote.category}
      </td>

      <td className="hidden py-4 px-4 align-top font-mono text-xs text-zinc-500 tabular-nums sm:table-cell whitespace-nowrap">
        <time dateTime={quote.fetched_at}>{formatTimestamp(quote.fetched_at)}</time>
      </td>

      <td className="py-4 pr-4 pl-2 text-right align-top sm:pr-6">
        <button
          type="button"
          onClick={() => onToggleFavorite(quote)}
          aria-pressed={quote.favorite}
          aria-label={
            quote.favorite
              ? `Remove quote by ${quote.author} from favorites`
              : `Bookmark quote by ${quote.author}`
          }
          className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
            quote.favorite
              ? 'border-[#1E3A8A]/40 bg-[#1E3A8A]/10 text-[#1E3A8A] hover:bg-[#1E3A8A]/15'
              : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-900'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 ${quote.favorite ? 'fill-[#1E3A8A] text-[#1E3A8A]' : ''}`}
            aria-hidden="true"
          />
        </button>
      </td>
    </tr>
  );
}
