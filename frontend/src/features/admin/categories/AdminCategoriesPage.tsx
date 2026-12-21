import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Input, Modal, Textarea, type DataTableColumn } from '@/components/ui';
import type { Category } from '@/types/entities';
import { FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';

export default function AdminCategoriesPage() {
  usePageMeta('Admin Categories');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');

  const { data = [], isLoading } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminApi.listCategories,
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      setOpen(false);
      setName('');
      setSlug('');
      setDescription('');
      pushToast({ type: 'success', title: 'Category created' });
    },
  });

  const columns: DataTableColumn<Category>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (r) => (
        <div className="flex items-center gap-3">
          <img src={r.imageUrl} alt={r.name} className="h-10 w-10 rounded object-cover" />
          <div>
            <p className="font-medium text-ink">{r.name}</p>
            <p className="font-mono text-xs text-ink-muted">/{r.slug}</p>
          </div>
        </div>
      ),
    },
    { key: 'desc', header: 'Description', render: (r) => <span className="text-xs text-ink-secondary">{r.description}</span> },
    { key: 'count', header: 'Products', render: (r) => <span className="font-mono">{r.productCount}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'neutral'}>{r.isActive ? 'Active' : 'Hidden'}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Categories</h1>
          <p className="text-sm text-ink-secondary">Organize catalog hierarchy and storefront navigation.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Add Category
        </Button>
      </div>

      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Category">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            createMutation.mutate({
              name: name.trim(),
              slug: slug.trim() || name.trim().toLowerCase().replace(/\s+/g, '-'),
              description: description.trim() || 'Curated collection',
              imageUrl: FALLBACK_PRODUCT_IMAGE,
              isActive: true,
            });
          }}
          className="space-y-4"
        >
          <Input label="Category Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated if empty" />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
