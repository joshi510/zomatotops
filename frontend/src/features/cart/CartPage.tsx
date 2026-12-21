import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useCartStore } from '@/store/cart.store';
import { useUIStore } from '@/store/ui.store';
import { cartApi, computeCartSummary } from '@/services/cart.api';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Breadcrumb, Button, Card, EmptyState } from '@/components/ui';
import { QuantitySelector } from '@/components/common/QuantitySelector';
import { formatINR } from '@/utils/format';

export default function CartPage() {
  usePageMeta('Shopping Bag', 'Review items in your shopping bag and apply promotional coupons.');
  const navigate = useNavigate();
  const { items, couponCode, updateQuantity, removeItem, applyCouponCode } = useCartStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const [couponInput, setCouponInput] = useState(couponCode ?? '');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const summary = computeCartSummary(items, couponCode);

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setApplying(true);
    try {
      const coupon = await cartApi.validateCoupon(code, summary.subtotal);
      applyCouponCode(coupon.code);
      pushToast({ type: 'success', title: `Coupon ${coupon.code} applied` });
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Shopping Bag' }]} />
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Shopping Bag</h1>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your shopping bag is empty"
          description="Explore our curated collection of apparel, bags, home objects, and studio audio."
          actionLabel="Explore Catalog"
          onAction={() => navigate('/products')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Items List */}
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => (
              <Card key={item.id} padding="sm" className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Link to={`/products/${item.productSlug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-md bg-subtle">
                  <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link to={`/products/${item.productSlug}`} className="font-display text-base font-semibold text-ink hover:text-accent-hover">
                    {item.productName}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Variant: {item.variantName} · <span className="font-mono">{item.sku}</span>
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    {formatINR(item.unitPrice)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <QuantitySelector
                    value={item.quantity}
                    max={item.maxStock}
                    onChange={(q) => updateQuantity(item.id, q)}
                  />
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-ink">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="mt-1 inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </Card>
            ))}

            <div className="pt-2">
              <Link to="/products" className="text-sm font-medium text-accent-hover hover:underline">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div>
            <Card className="sticky top-24 space-y-5">
              <h2 className="text-lg font-semibold text-ink">Order Summary</h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label htmlFor="coupon-input" className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
                  Promotional Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. AURELIA10"
                    className="h-10 flex-1 rounded-md border border-border-strong px-3 font-mono text-sm uppercase focus:border-accent focus:outline-none"
                  />
                  <Button type="submit" variant="outline" isLoading={applying}>
                    Apply
                  </Button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}
                {summary.couponCode && (
                  <div className="flex items-center justify-between rounded-md bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Tag className="h-3.5 w-3.5" /> {summary.couponCode} applied
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        applyCouponCode(null);
                        setCouponInput('');
                      }}
                      aria-label="Remove coupon"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </form>

              <dl className="space-y-2.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Subtotal</dt>
                  <dd className="font-mono font-medium text-ink">{formatINR(summary.subtotal)}</dd>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Coupon Discount</dt>
                    <dd className="font-mono">-{formatINR(summary.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Shipping Estimate</dt>
                  <dd className="font-mono font-medium text-ink">
                    {summary.shippingEstimate === 0 ? 'FREE' : formatINR(summary.shippingEstimate)}
                  </dd>
                </div>
                <div className="flex justify-between text-xs text-ink-muted">
                  <dt>Estimated GST (included)</dt>
                  <dd className="font-mono">{formatINR(summary.taxAmount)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-ink">
                  <dt>Grand Total</dt>
                  <dd className="font-mono">{formatINR(summary.grandTotal)}</dd>
                </div>
              </dl>

              <Button
                fullWidth
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
              </Button>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
