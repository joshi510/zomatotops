import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, Plus, Search, Trash2 } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Pagination,
  Select,
  type DataTableColumn,
} from '@/components/ui';
import type { Product } from '@/types/entities';
import { formatINR } from '@/utils/format';

export default function AdminProductsPage() {
  usePageMeta('Admin Products');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'price'>('name');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: queryKeys.adminProducts(),
    queryFn: adminApi.listAllProducts,
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminProducts() });
      qc.invalidateQueries({ queryKey: ['products'] });
      setDeleteTarget(null);
      pushToast({ type: 'info', title: 'Product deleted' });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchQ =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q));
        const matchStatus = !statusFilter || p.status === statusFilter;
        return matchQ && matchStatus;
      })
      .sort((a, b) =>
        sortBy === 'price' ? b.basePrice - a.basePrice : a.name.localeCompare(b.name)
      );
  }, [products, search, statusFilter, sortBy]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.images[0]?.url}
            alt={row.name}
            className="h-11 w-10 rounded object-cover"
          />
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="font-mono text-xs text-ink-muted">{row.variants[0]?.sku}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (row) => row.categoryName },
    {
      key: 'price',
      header: 'Price',
      sortable: true,
      render: (row) => <span className="font-mono font-medium">{formatINR(row.basePrice)}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (row) => {
        const totalStock = row.variants.reduce((s, v) => s + v.stockQuantity, 0);
        return (
          <Badge variant={totalStock <= 5 ? 'warning' : 'neutral'}>
            {totalStock} units ({row.variants.length} SKUs)
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Link
            to={`/admin/products/${row.id}/edit`}
            className="rounded-md p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink"
            aria-label={`Edit ${row.name}`}
          >
            <Edit className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
            aria-label={`Delete ${row.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Products</h1>
          <p className="text-sm text-ink-secondary">Manage catalog listings, pricing, and variants.</p>
        </div>
        <Link to="/admin/products/create">
          <Button leftIcon={<Plus className="h-4 w-4" />}>Add Product</Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by name, category, or SKU..."
            className="h-10 w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { label: 'All Statuses', value: '' },
            { label: 'ACTIVE', value: 'ACTIVE' },
            { label: 'DRAFT', value: 'DRAFT' },
            { label: 'ARCHIVED', value: 'ARCHIVED' },
          ]}
          className="w-44"
        />
      </div>

      <DataTable
        columns={columns}
        data={paged}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        sortBy={sortBy}
        onSort={(k) => setSortBy(k === 'price' ? 'price' : 'name')}
      />

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
