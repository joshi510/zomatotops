import { SearchX } from 'lucide-react';
import type { Product } from '@/types/entities';
import { EmptyState, ProductCardSkeleton } from '@/components/ui';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onReset?: () => void;
  columns?: 3 | 4;
}

export function ProductGrid({
  products,
  isLoading = false,
  emptyTitle = 'No products found',
  emptyDescription = 'Try clearing some filters or searching for another item.',
  onReset,
  columns = 4,
}: ProductGridProps) {
  const gridCols =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  if (isLoading) {
    return (
      <div className={`grid gap-4 sm:gap-6 ${gridCols}`}>
        {Array.from({ length: columns * 2 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<SearchX className="h-6 w-6" />}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={onReset ? 'Clear Filters' : undefined}
        onAction={onReset}
      />
    );
  }

  return (
    <div className={`grid gap-4 sm:gap-6 ${gridCols}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
