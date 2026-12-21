import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { productsApi } from '@/services/products.api';
import { queryKeys } from '@/lib/query-client';
import { formatINR } from '@/utils/format';

export function SearchBar({ onNavigate }: { onNavigate?: () => void }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const debounced = useDebounce(query, 240);
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: queryKeys.products({ q: debounced, pageSize: 5 }),
    queryFn: () => productsApi.list({ q: debounced, pageSize: 5 }),
    enabled: debounced.trim().length >= 2,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setFocused(false);
    onNavigate?.();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search merino, headphones, bags..."
          aria-label="Search products"
          className="h-10 w-full rounded-full border border-border bg-subtle/70 pl-10 pr-9 text-sm text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 rounded-full p-0.5 text-ink-muted hover:text-ink"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {focused && debounced.trim().length >= 2 && data && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-popover">
          {data.items.length > 0 ? (
            <ul className="divide-y divide-border">
              {data.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setFocused(false);
                      onNavigate?.();
                      navigate(`/products/${item.slug}`);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-subtle"
                  >
                    <img
                      src={item.images[0]?.url}
                      alt={item.name}
                      className="h-10 w-10 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                      <p className="text-xs text-ink-muted">{item.categoryName}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-ink">
                      {formatINR(item.basePrice)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-xs text-ink-muted">No matching products found.</p>
          )}
        </div>
      )}
    </div>
  );
}
