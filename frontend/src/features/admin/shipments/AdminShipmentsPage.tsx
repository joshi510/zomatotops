import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, DataTable, type DataTableColumn } from '@/components/ui';
import type { ShipmentRecord } from '@/types/entities';
import { formatDate } from '@/utils/format';

export default function AdminShipmentsPage() {
  usePageMeta('Admin Shipments');
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminShipments(),
    queryFn: adminApi.listShipments,
  });

  const columns: DataTableColumn<ShipmentRecord>[] = [
    { key: 'order', header: 'Order #', render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    { key: 'customer', header: 'Recipient', render: (r) => r.customerName },
    { key: 'carrier', header: 'Carrier', render: (r) => r.carrier },
    { key: 'tracking', header: 'Tracking #', render: (r) => <span className="font-mono text-xs">{r.trackingNumber}</span> },
    { key: 'eta', header: 'Est. Delivery', render: (r) => r.estimatedDelivery },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'DELIVERED' ? 'success' : 'info'}>{r.status}</Badge> },
    { key: 'updated', header: 'Updated', render: (r) => formatDate(r.updatedAt) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Shipments &amp; Tracking</h1>
        <p className="text-sm text-ink-secondary">Courier dispatches and live fulfillment milestones.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
