import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { wishlistApi } from '@/services/wishlist.api';
import { useWishlistStore } from '@/store/wishlist.store';
import { useCartStore } from '@/store/cart.store';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';
import { Breadcrumb, Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import type { Product } from '@/types/entities';

export default function WishlistPage() {
  usePageMeta('Saved Wishlist', 'View your saved products and move items to your bag.');
  const navigate = useNavigate();
  const { productIds, removeProduct } = useWishlistStore();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['wishlist', productIds],
    queryFn: () => wishlistApi.getProductsByIds(productIds),
  });

  const handleMoveToCart = (product: Product) => {
    const variant = product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];
    if (!variant || variant.stockQuantity <= 0) {
      pushToast({ type: 'warning', title: 'Currently out of stock' });
      return;
    }
    addItem({
      id: `${product.id}-${variant.id}`,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: variant.id,
      variantName: variant.name,
      sku: variant.sku,
      imageUrl: product.images[0]?.url ?? FALLBACK_PRODUCT_IMAGE,
      unitPrice: variant.price,
      compareAtPrice: variant.compareAtPrice,
      quantity: 1,
      maxStock: variant.stockQuantity,
    });
    removeProduct(product.id);
    pushToast({ type: 'success', title: 'Moved to bag', description: product.name });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Wishlist' }]} />
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Saved Wishlist</h1>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Your wishlist is empty"
          description="Save pieces you love to revisit or move into your bag later."
          actionLabel="Discover Products"
          onAction={() => navigate('/products')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <Card key={product.id} padding="none" className="flex flex-col overflow-hidden">
              <Link to={`/products/${product.slug}`} className="aspect-[4/5] bg-subtle">
                <img
                  src={product.images[0]?.url ?? FALLBACK_PRODUCT_IMAGE}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <span className="text-xs font-medium text-accent-hover">{product.categoryName}</span>
                <Link to={`/products/${product.slug}`} className="mt-1 font-display text-base font-semibold text-ink hover:underline">
                  {product.name}
                </Link>
                <div className="mt-2">
                  <PriceDisplay price={product.basePrice} compareAtPrice={product.compareAtPrice} size="sm" />
                </div>
                <div className="mt-4 flex gap-2 pt-2">
                  <Button
                    size="sm"
                    fullWidth
                    leftIcon={<ShoppingBag className="h-3.5 w-3.5" />}
                    onClick={() => handleMoveToCart(product)}
                  >
                    Move to Bag
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => removeProduct(product.id)}
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
