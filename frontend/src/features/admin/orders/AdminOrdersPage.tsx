import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Select, type DataTableColumn } from '@/components/ui';
import type { Order } from '@/types/entities';
import { formatDate, formatINR } from '@/utils/format';

export default function AdminOrdersPage() {
  usePageMeta('Admin Orders');
  const [statusFilter, setStatusFilter] = useState('');

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminOrders(),
    queryFn: adminApi.listAllOrders,
  });

  const filtered = useMemo(
    () => (statusFilter ? data.filter((o) => o.status === statusFilter) : data),
    [data, statusFilter]
  );

  const columns: DataTableColumn<Order>[] = [
    {
      key: 'number',
      header: 'Order #',
      render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (r) => (
        <div>
          <p className="font-medium">{r.customerName}</p>
          <p className="text-xs text-ink-muted">{r.customerEmail}</p>
        </div>
      ),
    },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.createdAt) },
    {
      key: 'payment',
      header: 'Payment',
      render: (r) => (
        <Badge variant={r.paymentStatus === 'PAID' ? 'success' : 'warning'}>{r.paymentStatus}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Fulfillment',
      render: (r) => <Badge variant="info">{r.status}</Badge>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (r) => <span className="font-mono font-semibold">{formatINR(r.grandTotal)}</span>,
    },
    {
      key: 'action',
      header: 'Details',
      align: 'right',
      render: (r) => (
        <Link to={`/admin/orders/${r.id}`}>
          <Button size="sm" variant="outline">Manage</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Orders</h1>
          <p className="text-sm text-ink-secondary">Process orders, inspect payment status, and update fulfillment.</p>
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { label: 'All Order Statuses', value: '' },
            { label: 'PENDING', value: 'PENDING' },
            { label: 'CONFIRMED', value: 'CONFIRMED' },
            { label: 'PROCESSING', value: 'PROCESSING' },
            { label: 'SHIPPED', value: 'SHIPPED' },
            { label: 'DELIVERED', value: 'DELIVERED' },
            { label: 'CANCELLED', value: 'CANCELLED' },
          ]}
          className="w-48"
        />
      </div>

      <DataTable columns={columns} data={filtered} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
