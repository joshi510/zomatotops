import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { ordersApi } from '@/services/orders.api';
import { useAuthStore } from '@/store/auth.store';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Breadcrumb, Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { formatDate, formatINR } from '@/utils/format';

export default function OrdersHistoryPage() {
  usePageMeta('Order History', 'View and track all your orders.');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: queryKeys.orders(user?.id),
    queryFn: () => ordersApi.listMyOrders(user?.id ?? ''),
    enabled: Boolean(user?.id),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'My Orders' }]} />
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">My Orders</h1>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No orders yet"
          description="Once you place an order, you can track shipments and request returns here."
          actionLabel="Start Shopping"
          onAction={() => navigate('/products')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div>
                  <span className="font-mono text-sm font-bold text-ink">{order.orderNumber}</span>
                  <p className="text-xs text-ink-muted">Placed on {formatDate(order.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      order.status === 'DELIVERED'
                        ? 'success'
                        : order.status === 'CANCELLED'
                          ? 'danger'
                          : 'info'
                    }
                  >
                    {order.status}
                  </Badge>
                  <Badge variant={order.paymentStatus === 'PAID' ? 'success' : 'warning'}>
                    {order.paymentStatus}
                  </Badge>
                  <span className="font-mono text-sm font-bold text-ink">
                    {formatINR(order.grandTotal)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {order.items.slice(0, 3).map((item) => (
                    <img
                      key={item.id}
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-14 w-12 rounded object-cover"
                    />
                  ))}
                  <div className="text-sm">
                    <p className="font-medium text-ink">{order.items[0]?.productName}</p>
                    {order.items.length > 1 && (
                      <p className="text-xs text-ink-muted">+{order.items.length - 1} more items</p>
                    )}
                  </div>
                </div>

                <Link to={`/orders/${order.id}`}>
                  <Button variant="outline" size="sm">
                    View Details &amp; Track
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
