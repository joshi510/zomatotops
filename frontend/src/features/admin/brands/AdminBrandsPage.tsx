import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Input, Modal, type DataTableColumn } from '@/components/ui';
import type { Brand } from '@/types/entities';

export default function AdminBrandsPage() {
  usePageMeta('Admin Brands');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('India');

  const { data = [], isLoading } = useQuery({
    queryKey: ['admin', 'brands'],
    queryFn: adminApi.listBrands,
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createBrand,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'brands'] });
      setOpen(false);
      setName('');
      pushToast({ type: 'success', title: 'Brand added' });
    },
  });

  const columns: DataTableColumn<Brand>[] = [
    { key: 'name', header: 'Brand Name', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'slug', header: 'Slug', render: (r) => <span className="font-mono text-xs">{r.slug}</span> },
    { key: 'country', header: 'Origin', render: (r) => r.country },
    { key: 'status', header: 'Status', render: (r) => <Badge variant="success">{r.isActive ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Brands</h1>
          <p className="text-sm text-ink-secondary">Partner ateliers and house labels.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Add Brand
        </Button>
      </div>

      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add Brand">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            createMutation.mutate({
              name: name.trim(),
              slug: name.trim().toLowerCase().replace(/\s+/g, '-'),
              country,
              isActive: true,
            });
          }}
          className="space-y-4"
        >
          <Input label="Brand Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Country of Origin" required value={country} onChange={(e) => setCountry(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
