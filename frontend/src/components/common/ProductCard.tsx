import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types/entities';
import { useWishlistStore } from '@/store/wishlist.store';
import { useCartStore } from '@/store/cart.store';
import { useUIStore } from '@/store/ui.store';
import { FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';
import { computeDiscountPercent } from '@/utils/format';
import { cn } from '@/utils/cn';
import { PriceDisplay } from './PriceDisplay';
import { RatingStars } from './RatingStars';

export function ProductCard({ product }: { product: Product }) {
  const { productIds, toggleProduct } = useWishlistStore();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const isWishlisted = productIds.includes(product.id);
  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];
  const defaultVariant = product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];
  const isOutOfStock = !product.variants.some((v) => v.stockQuantity > 0);
  const discount = computeDiscountPercent(product.basePrice, product.compareAtPrice);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!defaultVariant || defaultVariant.stockQuantity <= 0) return;

    addItem({
      id: `${product.id}-${defaultVariant.id}`,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: defaultVariant.id,
      variantName: defaultVariant.name,
      sku: defaultVariant.sku,
      imageUrl: primaryImage?.url ?? FALLBACK_PRODUCT_IMAGE,
      unitPrice: defaultVariant.price,
      compareAtPrice: defaultVariant.compareAtPrice,
      quantity: 1,
      maxStock: defaultVariant.stockQuantity,
    });
    pushToast({
      type: 'success',
      title: 'Added to bag',
      description: `${product.name} (${defaultVariant.name})`,
    });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    const added = toggleProduct(product.id);
    pushToast({
      type: 'info',
      title: added ? 'Saved to wishlist' : 'Removed from wishlist',
      description: product.name,
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong">
      <div className="relative aspect-[4/5] overflow-hidden bg-subtle">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={primaryImage?.url ?? FALLBACK_PRODUCT_IMAGE}
            alt={primaryImage?.alt ?? product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discount > 0 && (
            <span className="rounded bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">
              Save {discount}%
            </span>
          )}
          {product.tags.includes('new-arrival') && (
            <span className="rounded bg-white/95 px-2 py-0.5 text-[11px] font-medium text-ink shadow-sm">
              New
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          className={cn(
            'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors hover:bg-white',
            isWishlisted ? 'text-accent' : 'text-ink-secondary hover:text-ink'
          )}
        >
          <Heart className={cn('h-4 w-4', isWishlisted && 'fill-current')} />
        </button>

        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-primary/95 py-2.5 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-sm transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:bg-ink-muted"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            {isOutOfStock ? 'Out of Stock' : 'Quick Add'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-hover">
            {product.categoryName}
          </span>
          <span className="text-[11px] text-ink-muted">{product.brandName}</span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 font-display text-base font-semibold text-ink hover:text-accent-hover"
        >
          {product.name}
        </Link>

        <div className="mt-1.5">
          <RatingStars rating={product.ratingAverage} count={product.reviewCount} />
        </div>

        <div className="mt-auto pt-3">
          <PriceDisplay price={product.basePrice} compareAtPrice={product.compareAtPrice} size="sm" />
        </div>
      </div>
    </article>
  );
}
