import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, type DataTableColumn } from '@/components/ui';
import type { User } from '@/types/entities';
import { formatDate } from '@/utils/format';

export default function AdminCustomersPage() {
  usePageMeta('Admin Customers');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminCustomers(),
    queryFn: adminApi.listCustomers,
  });

  const toggleMutation = useMutation({
    mutationFn: adminApi.toggleUserStatus,
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: queryKeys.adminCustomers() });
      pushToast({ type: 'info', title: `${updated.fullName} is now ${updated.status}` });
    },
  });

  const columns: DataTableColumn<User>[] = [
    { key: 'name', header: 'Customer', render: (r) => <span className="font-medium">{r.fullName}</span> },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'phone', header: 'Phone', render: (r) => <span className="font-mono text-xs">{r.phone ?? '—'}</span> },
    { key: 'joined', header: 'Joined', render: (r) => formatDate(r.createdAt) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={r.status === 'ACTIVE' ? 'success' : 'danger'}>{r.status}</Badge>,
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => toggleMutation.mutate(r.id)}>
          {r.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Customers</h1>
        <p className="text-sm text-ink-secondary">Registered shopper directory and account controls.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
