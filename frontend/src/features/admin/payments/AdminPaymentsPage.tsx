import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, DataTable, type DataTableColumn } from '@/components/ui';
import type { PaymentRecord } from '@/types/entities';
import { formatDateTime, formatINR } from '@/utils/format';

export default function AdminPaymentsPage() {
  usePageMeta('Admin Payments');
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminPayments(),
    queryFn: adminApi.listPayments,
  });

  const columns: DataTableColumn<PaymentRecord>[] = [
    { key: 'order', header: 'Order #', render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    { key: 'customer', header: 'Customer', render: (r) => r.customerName },
    { key: 'provider', header: 'Provider', render: (r) => r.provider },
    { key: 'ref', header: 'Provider Ref', render: (r) => <span className="font-mono text-xs">{r.providerPaymentId ?? '—'}</span> },
    { key: 'amount', header: 'Amount', render: (r) => <span className="font-mono font-medium">{formatINR(r.amount)}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'PAID' ? 'success' : 'warning'}>{r.status}</Badge> },
    { key: 'date', header: 'Date', render: (r) => <span className="text-xs text-ink-muted">{formatDateTime(r.createdAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Payments &amp; Transactions</h1>
        <p className="text-sm text-ink-secondary">Razorpay verified captures and COD settlements.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
