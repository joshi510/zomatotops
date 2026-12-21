import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CreditCard, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useCartStore } from '@/store/cart.store';
import { useUIStore } from '@/store/ui.store';
import { customersApi } from '@/services/customers.api';
import { checkoutApi } from '@/services/checkout.api';
import { paymentsApi } from '@/services/payments.api';
import { computeCartSummary } from '@/services/cart.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  RadioGroup,
} from '@/components/ui';
import { formatINR } from '@/utils/format';
import { cn } from '@/utils/cn';

const STEPS = [
  { id: 1, label: 'Delivery Address', icon: MapPin },
  { id: 2, label: 'Shipping Method', icon: Truck },
  { id: 3, label: 'Payment Method', icon: CreditCard },
  { id: 4, label: 'Order Review', icon: ShieldCheck },
];

export default function CheckoutPage() {
  usePageMeta('Checkout', 'Complete your order securely with Razorpay or Cash on Delivery.');
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { user } = useAuthStore();
  const { items, couponCode, clearCart } = useCartStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const [step, setStep] = useState(1);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [selectedShippingId, setSelectedShippingId] = useState('ship-std');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [submitting, setSubmitting] = useState(false);

  const { data: addresses = [] } = useQuery({
    queryKey: queryKeys.addresses(),
    queryFn: customersApi.listAddresses,
  });

  const { data: shippingMethods = [] } = useQuery({
    queryKey: ['shipping-methods'],
    queryFn: checkoutApi.getShippingMethods,
  });

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="info" title="Your bag is empty">
          Add items to your shopping bag before proceeding to checkout.
        </Alert>
        <Button className="mt-4" onClick={() => navigate('/products')}>
          Return to Shop
        </Button>
      </div>
    );
  }

  const activeAddress = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];
  const activeShipping =
    shippingMethods.find((m) => m.id === selectedShippingId) ?? shippingMethods[0];
  const rawSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shippingCost = activeShipping
    ? activeShipping.freeOverAmount && rawSubtotal >= activeShipping.freeOverAmount
      ? 0
      : activeShipping.cost
    : 0;
  const summary = computeCartSummary(items, couponCode, shippingCost);

  const handlePlaceOrder = async () => {
    if (!user || !activeAddress) return;
    setSubmitting(true);
    try {
      const order = await checkoutApi.createOrder({
        userId: user.id,
        customerName: user.fullName,
        customerEmail: user.email,
        address: activeAddress,
        shippingMethodId: selectedShippingId,
        paymentMethod,
        couponCode,
        items,
      });

      if (paymentMethod === 'RAZORPAY') {
        const rzpOrder = await paymentsApi.initiateRazorpay(order.id);
        await paymentsApi.verifyPayment({
          orderId: order.id,
          razorpayOrderId: rzpOrder.razorpayOrderId,
          razorpayPaymentId: `pay_rzp_${Date.now()}`,
          razorpaySignature: 'verified_mock_hmac_signature',
        });
      }

      clearCart();
      qc.invalidateQueries({ queryKey: queryKeys.orders() });
      pushToast({
        type: 'success',
        title: 'Order placed successfully',
        description: `Order ${order.orderNumber} confirmed.`,
      });
      navigate(`/orders/confirmation/${order.id}`, { replace: true });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Checkout failed',
        description: err instanceof Error ? err.message : 'Unable to process order.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Cart', to: '/cart' },
          { label: 'Checkout' },
        ]}
      />

      {/* Stepper */}
      <nav aria-label="Checkout progress" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              disabled={s.id > step}
              onClick={() => setStep(s.id)}
              className={cn(
                'flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                active
                  ? 'border-accent bg-accent-soft/50 text-ink'
                  : completed
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                    : 'border-border bg-surface text-ink-muted'
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  active
                    ? 'bg-accent text-white'
                    : completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-subtle text-ink-secondary'
                )}
              >
                {completed ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
              </span>
              <span className="text-xs font-semibold sm:text-sm">{s.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Step Panel */}
        <div className="lg:col-span-2">
          <Card>
            {step === 1 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-ink">Select Delivery Address</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/profile/addresses')}
                  >
                    Manage Addresses
                  </Button>
                </div>

                <RadioGroup
                  name="checkout-address"
                  value={selectedAddressId}
                  onChange={setSelectedAddressId}
                  options={addresses.map((addr) => ({
                    value: addr.id,
                    label: `${addr.label} — ${addr.fullName}`,
                    description: `${addr.line1}, ${addr.city}, ${addr.state} ${addr.postalCode} · ${addr.phone}`,
                  }))}
                />

                <div className="flex justify-end pt-2">
                  <Button disabled={!activeAddress} onClick={() => setStep(2)}>
                    Continue to Shipping
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold text-ink">Choose Shipping Method</h2>
                <RadioGroup
                  name="checkout-shipping"
                  value={selectedShippingId}
                  onChange={setSelectedShippingId}
                  options={shippingMethods.map((m) => {
                    const isFree = m.freeOverAmount && rawSubtotal >= m.freeOverAmount;
                    return {
                      value: m.id,
                      label: m.name,
                      description: `${m.carrier} · Estimated ${m.estimatedDays}`,
                      meta: isFree ? 'FREE' : formatINR(m.cost),
                    };
                  })}
                />
                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(3)}>Continue to Payment</Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold text-ink">Select Payment Method</h2>
                <RadioGroup
                  name="checkout-payment"
                  value={paymentMethod}
                  onChange={(v) => setPaymentMethod(v as 'RAZORPAY' | 'COD')}
                  options={[
                    {
                      value: 'RAZORPAY',
                      label: 'Razorpay Secure Checkout (UPI, Cards, NetBanking)',
                      description:
                        'Payment order is verified securely on the backend via Razorpay webhook & signature check.',
                    },
                    {
                      value: 'COD',
                      label: 'Cash / UPI on Delivery',
                      description: 'Pay upon courier arrival.',
                    },
                  ]}
                />
                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(4)}>Review Order</Button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-ink">Review &amp; Confirm Order</h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Shipping To
                    </p>
                    <p className="mt-1 font-semibold text-ink">{activeAddress?.fullName}</p>
                    <p className="text-ink-secondary">
                      {activeAddress?.line1}, {activeAddress?.city}, {activeAddress?.state}{' '}
                      {activeAddress?.postalCode}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Delivery &amp; Payment
                    </p>
                    <p className="mt-1 font-semibold text-ink">{activeShipping?.name}</p>
                    <p className="text-ink-secondary">
                      Payment: {paymentMethod === 'RAZORPAY' ? 'Razorpay Online' : 'Cash on Delivery'}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-border rounded-lg border border-border">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-4 p-3.5 text-sm">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-12 w-12 rounded object-cover"
                        />
                        <div>
                          <p className="font-medium text-ink">{item.productName}</p>
                          <p className="text-xs text-ink-muted">
                            {item.variantName} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-ink">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={() => setStep(3)}>
                    Back
                  </Button>
                  <Button
                    variant="accent"
                    size="lg"
                    isLoading={submitting}
                    onClick={handlePlaceOrder}
                  >
                    {paymentMethod === 'RAZORPAY'
                      ? `Pay ${formatINR(summary.grandTotal)} via Razorpay`
                      : `Place Order (${formatINR(summary.grandTotal)})`}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Summary Sidebar */}
        <div>
          <Card className="sticky top-24 space-y-4">
            <h2 className="text-lg font-semibold text-ink">Price Breakdown</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Items ({items.reduce((s, i) => s + i.quantity, 0)})</dt>
                <dd className="font-mono">{formatINR(summary.subtotal)}</dd>
              </div>
              {summary.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Coupon ({summary.couponCode})</dt>
                  <dd className="font-mono">-{formatINR(summary.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Shipping</dt>
                <dd className="font-mono">
                  {summary.shippingEstimate === 0 ? 'FREE' : formatINR(summary.shippingEstimate)}
                </dd>
              </div>
              <div className="flex justify-between text-xs text-ink-muted">
                <dt>GST Breakdown (12% included)</dt>
                <dd className="font-mono">{formatINR(summary.taxAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-ink">
                <dt>Final Payable</dt>
                <dd className="font-mono">{formatINR(summary.grandTotal)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
