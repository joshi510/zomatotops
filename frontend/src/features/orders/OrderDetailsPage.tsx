import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Truck, XCircle } from 'lucide-react';
import { ordersApi } from '@/services/orders.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  Modal,
  Skeleton,
  Textarea,
} from '@/components/ui';
import { formatDateTime, formatINR } from '@/utils/format';

export default function OrderDetailsPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [actionModal, setActionModal] = useState<'cancel' | 'return' | null>(null);
  const [reason, setReason] = useState('');

  const { data: order, isLoading } = useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => ordersApi.getById(id),
    enabled: Boolean(id),
  });

  usePageMeta(order ? `Order ${order.orderNumber}` : 'Order Details');

  const cancelMutation = useMutation({
    mutationFn: () => ordersApi.requestCancellation(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.order(id) });
      setActionModal(null);
      setReason('');
      pushToast({ type: 'info', title: 'Order cancelled' });
    },
  });

  const returnMutation = useMutation({
    mutationFn: () => ordersApi.requestReturn(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.order(id) });
      setActionModal(null);
      setReason('');
      pushToast({ type: 'success', title: 'Return request submitted' });
    },
  });

  if (isLoading || !order) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'My Orders', to: '/orders' },
          { label: order.orderNumber },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-bold text-ink">{order.orderNumber}</h1>
          <p className="text-xs text-ink-muted">Placed on {formatDateTime(order.createdAt)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">{order.status}</Badge>
          <Badge variant={order.paymentStatus === 'PAID' ? 'success' : 'warning'}>
            Payment: {order.paymentStatus}
          </Badge>
          {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<XCircle className="h-4 w-4 text-red-600" />}
              onClick={() => setActionModal('cancel')}
            >
              Cancel Order
            </Button>
          )}
          {order.status === 'DELIVERED' && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setActionModal('return')}
            >
              Request Return
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <Card>
            <h2 className="mb-4 text-base font-semibold text-ink">Items Ordered</h2>
            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <img src={item.imageUrl} alt={item.productName} className="h-14 w-12 rounded object-cover" />
                    <div>
                      <p className="font-medium text-ink">{item.productName}</p>
                      <p className="text-xs text-ink-muted">
                        {item.variantName} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-ink">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Shipment & Timeline */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <Truck className="h-4 w-4 text-accent-hover" /> Shipment &amp; Timeline
              </h2>
              {order.trackingNumber && (
                <span className="font-mono text-xs text-ink-secondary">
                  {order.carrier} · {order.trackingNumber}
                </span>
              )}
            </div>

            <ol className="space-y-4 border-l-2 border-border pl-4">
              {order.timeline.map((ev) => (
                <li key={ev.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                    {ev.status}
                  </p>
                  <p className="text-sm text-ink-secondary">{ev.note}</p>
                  <p className="text-xs text-ink-muted">{formatDateTime(ev.timestamp)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Address & Totals */}
        <div className="space-y-6">
          <Card className="text-sm">
            <h2 className="mb-2 text-base font-semibold text-ink">Delivery Address</h2>
            <p className="font-medium text-ink">{order.shippingAddress.fullName}</p>
            <p className="text-ink-secondary">
              {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
              {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">{order.shippingAddress.phone}</p>
          </Card>

          <Card className="space-y-2 text-sm">
            <h2 className="mb-2 text-base font-semibold text-ink">Payment Summary</h2>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Subtotal</span>
              <span className="font-mono">{formatINR(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono">-{formatINR(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-secondary">Shipping</span>
              <span className="font-mono">
                {order.shippingAmount === 0 ? 'FREE' : formatINR(order.shippingAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 font-bold">
              <span>Grand Total</span>
              <span className="font-mono">{formatINR(order.grandTotal)}</span>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={actionModal === 'cancel' ? 'Request Order Cancellation' : 'Request Product Return'}
      >
        <div className="space-y-4">
          <Textarea
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please share the reason for your request..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setActionModal(null)}>
              Close
            </Button>
            <Button
              variant={actionModal === 'cancel' ? 'danger' : 'primary'}
              disabled={reason.trim().length < 5}
              isLoading={cancelMutation.isPending || returnMutation.isPending}
              onClick={() =>
                actionModal === 'cancel' ? cancelMutation.mutate() : returnMutation.mutate()
              }
            >
              Submit Request
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
