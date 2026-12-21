import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Input, Modal, Select, type DataTableColumn } from '@/components/ui';
import type { User } from '@/types/entities';
import type { UserRole } from '@/types/enums';

export default function AdminStaffPage() {
  usePageMeta('Staff Management');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminStaff(),
    queryFn: adminApi.listStaff,
  });

  const inviteMutation = useMutation({
    mutationFn: adminApi.inviteStaff,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminStaff() });
      setOpen(false);
      setFullName('');
      setEmail('');
      pushToast({ type: 'success', title: 'Staff member invited' });
    },
  });

  const columns: DataTableColumn<User>[] = [
    { key: 'name', header: 'Name', render: (r) => <span className="font-medium">{r.fullName}</span> },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'role', header: 'Role', render: (r) => <Badge variant={r.role === 'ADMIN' ? 'accent' : 'info'}>{r.role}</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant="success">{r.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Staff &amp; RBAC Access</h1>
          <p className="text-sm text-ink-secondary">Manage administrative and fulfillment team members.</p>
        </div>
        <Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Invite Member
        </Button>
      </div>

      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Invite Staff or Admin">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!fullName.trim() || !email.trim()) return;
            inviteMutation.mutate({ fullName: fullName.trim(), email: email.trim(), role });
          }}
          className="space-y-4"
        >
          <Input label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email Address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            options={[
              { label: 'STAFF (Orders, Inventory, Shipments)', value: 'STAFF' },
              { label: 'ADMIN (Full Access)', value: 'ADMIN' },
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={inviteMutation.isPending}>Send Invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
