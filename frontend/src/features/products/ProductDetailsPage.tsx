import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Heart, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { productsApi } from '@/services/products.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useCartStore } from '@/store/cart.store';
import { useWishlistStore } from '@/store/wishlist.store';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { mockDb, FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { RatingStars } from '@/components/common/RatingStars';
import { QuantitySelector } from '@/components/common/QuantitySelector';
import { ProductGrid } from '@/components/common/ProductGrid';
import { formatDate } from '@/utils/format';
import { cn } from '@/utils/cn';

export default function ProductDetailsPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { user, isAuthenticated } = useAuthStore();
  const addItem = useCartStore((s) => s.addItem);
  const { productIds: wishlistIds, toggleProduct } = useWishlistStore();
  const { recentlyViewedIds, addRecentlyViewed, pushToast } = useUIStore();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const { data: product, isLoading, isError } = useQuery({
    queryKey: queryKeys.product(slug),
    queryFn: () => productsApi.getBySlug(slug),
    enabled: Boolean(slug),
  });

  usePageMeta(product?.name ?? 'Product Details', product?.shortDescription);

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      setQuantity(1);
      const firstInStock = product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];
      setSelectedVariantId(firstInStock?.id ?? '');
      addRecentlyViewed(product.id);
    }
  }, [product, addRecentlyViewed]);

  const { data: relatedProducts = [] } = useQuery({
    queryKey: queryKeys.relatedProducts(product?.id ?? ''),
    queryFn: () => productsApi.getRelated(product!.id),
    enabled: Boolean(product?.id),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: queryKeys.productReviews(product?.id ?? ''),
    queryFn: () => productsApi.getReviews(product!.id),
    enabled: Boolean(product?.id),
  });

  const reviewMutation = useMutation({
    mutationFn: productsApi.createReview,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.productReviews(product!.id) });
      setReviewModalOpen(false);
      setReviewTitle('');
      setReviewComment('');
      pushToast({ type: 'success', title: 'Review published', description: 'Thank you for sharing feedback.' });
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-[4/5] w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="error" title="Product not found">
          This product may have been archived or moved.{' '}
          <Link to="/products" className="font-semibold underline">
            Return to catalog
          </Link>
        </Alert>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const activeImage = product.images[selectedImageIdx] ?? product.images[0];
  const isWishlisted = wishlistIds.includes(product.id);
  const inStock = (activeVariant?.stockQuantity ?? 0) > 0;

  const recentlyViewedProducts = mockDb.products
    .filter((p) => recentlyViewedIds.includes(p.id) && p.id !== product.id)
    .slice(0, 4);

  const handleAddToCart = (redirectCheckout = false) => {
    if (!activeVariant || !inStock) return;
    addItem({
      id: `${product.id}-${activeVariant.id}`,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: activeVariant.id,
      variantName: activeVariant.name,
      sku: activeVariant.sku,
      imageUrl: product.images[0]?.url ?? FALLBACK_PRODUCT_IMAGE,
      unitPrice: activeVariant.price,
      compareAtPrice: activeVariant.compareAtPrice,
      quantity,
      maxStock: activeVariant.stockQuantity,
    });

    if (redirectCheckout) {
      navigate('/checkout');
    } else {
      pushToast({
        type: 'success',
        title: 'Added to shopping bag',
        description: `${quantity} × ${product.name} (${activeVariant.name})`,
      });
    }
  };

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !user) {
      navigate(`/login?redirect=/products/${product.slug}`);
      return;
    }
    if (!reviewTitle.trim() || !reviewComment.trim()) return;
    reviewMutation.mutate({
      productId: product.id,
      userId: user.id,
      authorName: user.fullName,
      rating: Number(reviewRating),
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: product.categoryName, to: `/categories/${product.categorySlug}` },
            { label: product.name },
          ]}
        />

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="aspect-[4/5] overflow-hidden rounded-xl border border-border bg-subtle">
              <img
                src={activeImage?.url ?? FALLBACK_PRODUCT_IMAGE}
                alt={activeImage?.alt ?? product.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                }}
                className="h-full w-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={cn(
                      'h-20 w-20 overflow-hidden rounded-lg border-2 transition-colors',
                      idx === selectedImageIdx ? 'border-accent' : 'border-border'
                    )}
                  >
                    <img src={img.url} alt={img.alt} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Variant Selection */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
                {product.brandName}
              </span>
              <span className="font-mono text-xs text-ink-muted">
                SKU: {activeVariant?.sku ?? 'N/A'}
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <RatingStars rating={product.ratingAverage} count={product.reviewCount} size="md" />
              {inStock ? (
                <Badge variant="success">
                  In Stock ({activeVariant.stockQuantity} left)
                </Badge>
              ) : (
                <Badge variant="danger">Out of Stock</Badge>
              )}
            </div>

            <div className="mt-5 border-y border-border py-4">
              <PriceDisplay
                price={activeVariant?.price ?? product.basePrice}
                compareAtPrice={activeVariant?.compareAtPrice ?? product.compareAtPrice}
                size="lg"
              />
              <p className="mt-1 text-xs text-ink-muted">Inclusive of all applicable taxes</p>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

            {/* Variants */}
            <div className="mt-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Select Variant
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  const unavailable = variant.stockQuantity <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors',
                        selected
                          ? 'border-primary bg-primary text-white'
                          : 'border-border-strong bg-surface text-ink hover:border-accent',
                        unavailable && !selected && 'opacity-50 line-through'
                      )}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      <span>{variant.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <QuantitySelector
                value={quantity}
                max={Math.max(1, activeVariant?.stockQuantity ?? 1)}
                onChange={setQuantity}
                disabled={!inStock}
              />

              <Button
                size="lg"
                disabled={!inStock}
                leftIcon={<ShoppingBag className="h-4 w-4" />}
                onClick={() => handleAddToCart(false)}
                className="flex-1"
              >
                {inStock ? 'Add to Bag' : 'Out of Stock'}
              </Button>

              <Button
                variant="accent"
                size="lg"
                disabled={!inStock}
                onClick={() => handleAddToCart(true)}
              >
                Buy Now
              </Button>

              <Button
                variant="outline"
                size="icon"
                className="h-12 w-12"
                onClick={() => {
                  const added = toggleProduct(product.id);
                  pushToast({
                    type: 'info',
                    title: added ? 'Saved to wishlist' : 'Removed from wishlist',
                  });
                }}
                aria-label="Toggle wishlist"
              >
                <Heart className={cn('h-5 w-5', isWishlisted && 'fill-accent text-accent')} />
              </Button>
            </div>

            {/* Guarantees */}
            <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg bg-subtle/70 p-4 text-xs text-ink-secondary sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-accent-hover" />
                <span>Free insured shipping over ₹7,500</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-accent-hover" />
                <span>14-day hassle-free returns</span>
              </div>
            </div>

            {/* Specifications */}
            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Specifications
              </h2>
              <dl className="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-2 px-4 py-2.5 text-sm">
                    <dt className="text-ink-muted">{key}</dt>
                    <dd className="font-medium text-ink">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="border-t border-border pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">Customer Reviews</h2>
            <div className="mt-1">
              <RatingStars rating={product.ratingAverage} count={reviews.length} size="md" />
            </div>
          </div>
          <Button variant="outline" onClick={() => setReviewModalOpen(true)}>
            Write a Review
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.length === 0 ? (
            <p className="text-sm text-ink-muted">No reviews yet. Be the first to review this piece.</p>
          ) : (
            reviews.map((rev) => (
              <Card key={rev.id} padding="sm">
                <div className="flex items-center justify-between gap-2">
                  <RatingStars rating={rev.rating} />
                  {rev.isVerifiedPurchase && <Badge variant="success">Verified Purchase</Badge>}
                </div>
                <h3 className="mt-2 font-semibold text-ink">{rev.title}</h3>
                <p className="mt-1 text-sm text-ink-secondary">{rev.comment}</p>
                <p className="mt-3 text-xs text-ink-muted">
                  {rev.authorName} · {formatDate(rev.createdAt)}
                </p>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-border pt-12">
          <h2 className="mb-6 text-2xl font-bold text-ink">Related Creations</h2>
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="border-t border-border pt-12">
          <h2 className="mb-6 text-2xl font-bold text-ink">Recently Viewed</h2>
          <ProductGrid products={recentlyViewedProducts} />
        </section>
      )}

      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Write a Product Review"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <Select
            label="Rating"
            value={reviewRating}
            onChange={(e) => setReviewRating(e.target.value)}
            options={[
              { label: '5 — Exceptional', value: '5' },
              { label: '4 — Very Good', value: '4' },
              { label: '3 — Average', value: '3' },
              { label: '2 — Below Expectations', value: '2' },
              { label: '1 — Poor', value: '1' },
            ]}
          />
          <Input
            label="Review Headline"
            required
            value={reviewTitle}
            onChange={(e) => setReviewTitle(e.target.value)}
            placeholder="Summarize your experience"
          />
          <Textarea
            label="Your Review"
            required
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Share details on quality, sizing, or finish..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={reviewMutation.isPending}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
