import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/services/orders.api';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, Card, Input, Select, Skeleton } from '@/components/ui';
import type { FulfillmentStatus, OrderStatus } from '@/types/enums';
import { formatDateTime, formatINR } from '@/utils/format';

export default function AdminOrderDetailsPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: order, isLoading } = useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => ordersApi.getById(id),
    enabled: Boolean(id),
  });

  usePageMeta(order ? `Manage ${order.orderNumber}` : 'Order Details');

  const [status, setStatus] = useState<OrderStatus>('CONFIRMED');
  const [fulfillmentStatus, setFulfillmentStatus] = useState<FulfillmentStatus>('UNFULFILLED');
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    if (order) {
      setStatus(order.status);
      setFulfillmentStatus(order.fulfillmentStatus);
      setTrackingNumber(order.trackingNumber ?? '');
    }
  }, [order]);

  const updateMutation = useMutation({
    mutationFn: () =>
      adminApi.updateOrderStatus(id, {
        status,
        fulfillmentStatus,
        trackingNumber: trackingNumber || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.order(id) });
      qc.invalidateQueries({ queryKey: queryKeys.adminOrders() });
      pushToast({ type: 'success', title: 'Order status updated' });
    },
  });

  if (isLoading || !order) {
    return <Skeleton className="h-72 w-full" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-bold text-ink">{order.orderNumber}</h1>
          <p className="text-xs text-ink-muted">
            {order.customerName} ({order.customerEmail}) · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="info">{order.status}</Badge>
          <Badge variant={order.paymentStatus === 'PAID' ? 'success' : 'warning'}>
            {order.paymentStatus}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-base font-semibold text-ink">Order Line Items</h2>
            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <img src={item.imageUrl} alt={item.productName} className="h-12 w-12 rounded object-cover" />
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="font-mono text-xs text-ink-muted">
                        {item.sku} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-border pt-3 font-bold">
              <span>Grand Total</span>
              <span className="font-mono">{formatINR(order.grandTotal)}</span>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-semibold text-ink">Order Timeline</h2>
            <ul className="space-y-3 border-l-2 border-border pl-4 text-sm">
              {order.timeline.map((ev) => (
                <li key={ev.id}>
                  <p className="text-xs font-semibold text-ink">{ev.status}</p>
                  <p className="text-ink-secondary">{ev.note}</p>
                  <p className="text-xs text-ink-muted">{formatDateTime(ev.timestamp)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-ink">Update Fulfillment</h2>
            <Select
              label="Order Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              options={[
                { label: 'PENDING', value: 'PENDING' },
                { label: 'CONFIRMED', value: 'CONFIRMED' },
                { label: 'PROCESSING', value: 'PROCESSING' },
                { label: 'SHIPPED', value: 'SHIPPED' },
                { label: 'DELIVERED', value: 'DELIVERED' },
                { label: 'CANCELLED', value: 'CANCELLED' },
              ]}
            />
            <Select
              label="Fulfillment Status"
              value={fulfillmentStatus}
              onChange={(e) => setFulfillmentStatus(e.target.value as FulfillmentStatus)}
              options={[
                { label: 'UNFULFILLED', value: 'UNFULFILLED' },
                { label: 'PACKED', value: 'PACKED' },
                { label: 'IN_TRANSIT', value: 'IN_TRANSIT' },
                { label: 'OUT_FOR_DELIVERY', value: 'OUT_FOR_DELIVERY' },
                { label: 'DELIVERED', value: 'DELIVERED' },
              ]}
            />
            <Input
              label="Tracking Number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. BD-884920145IN"
            />
            <Button
              fullWidth
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
            >
              Save Fulfillment Update
            </Button>
          </Card>

          <Card className="text-sm">
            <h2 className="mb-2 text-base font-semibold text-ink">Shipping Destination</h2>
            <p className="font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-ink-secondary">
              {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
              {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">{order.shippingAddress.phone}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
