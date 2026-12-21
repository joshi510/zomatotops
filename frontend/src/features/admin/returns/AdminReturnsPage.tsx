import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, type DataTableColumn } from '@/components/ui';
import type { ReturnRequest } from '@/types/entities';
import type { ReturnStatus } from '@/types/enums';
import { formatDate, formatINR } from '@/utils/format';

export default function AdminReturnsPage() {
  usePageMeta('Returns & Refunds');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminReturns(),
    queryFn: adminApi.listReturns,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReturnStatus }) =>
      adminApi.updateReturnStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminReturns() });
      pushToast({ type: 'success', title: 'Return status updated' });
    },
  });

  const columns: DataTableColumn<ReturnRequest>[] = [
    { key: 'order', header: 'Order #', render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    { key: 'customer', header: 'Customer', render: (r) => r.customerName },
    { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs text-ink-secondary">{r.reason}</span> },
    { key: 'amount', header: 'Refund', render: (r) => <span className="font-mono">{formatINR(r.refundAmount)}</span> },
    { key: 'date', header: 'Requested', render: (r) => formatDate(r.createdAt) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'REFUNDED' || r.status === 'APPROVED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex gap-2">
          <Button size="sm" variant="outline" onClick={() => updateMutation.mutate({ id: r.id, status: 'APPROVED' })}>
            Approve
          </Button>
          <Button size="sm" variant="accent" onClick={() => updateMutation.mutate({ id: r.id, status: 'REFUNDED' })}>
            Mark Refunded
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Returns &amp; Refunds</h1>
        <p className="text-sm text-ink-secondary">Review eligibility and issue Razorpay refunds.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
