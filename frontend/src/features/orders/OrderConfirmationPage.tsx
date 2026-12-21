import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Package } from 'lucide-react';
import { ordersApi } from '@/services/orders.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button, Card, Skeleton } from '@/components/ui';
import { formatINR } from '@/utils/format';

export default function OrderConfirmationPage() {
  usePageMeta('Order Confirmed', 'Your Aurelia Maison order confirmation.');
  const { orderId = '' } = useParams();

  const { data: order, isLoading } = useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: () => ordersApi.getById(orderId),
    enabled: Boolean(orderId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <Card padding="lg" className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">Thank You for Your Order</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Order <span className="font-mono font-semibold text-ink">{order?.orderNumber}</span> has
          been confirmed and dispatched to our fulfillment atelier.
        </p>

        {order && (
          <div className="mt-6 rounded-lg border border-border bg-subtle/50 p-4 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Payment Status</span>
              <span className="font-semibold text-emerald-700">{order.paymentStatus}</span>
            </div>
            <div className="mt-2 flex justify-between">
              <span className="text-ink-muted">Delivery Address</span>
              <span className="font-medium text-ink">
                {order.shippingAddress.city}, {order.shippingAddress.postalCode}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-border pt-2 font-bold">
              <span>Total Paid</span>
              <span className="font-mono">{formatINR(order.grandTotal)}</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order && (
            <Link to={`/orders/${order.id}`}>
              <Button leftIcon={<Package className="h-4 w-4" />}>Track &amp; View Order</Button>
            </Link>
          )}
          <Link to="/products">
            <Button variant="outline">Continue Shopping</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
