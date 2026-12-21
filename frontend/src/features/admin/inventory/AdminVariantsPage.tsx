import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { inventoryApi, type InventoryItemRow } from '@/services/inventory.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, type DataTableColumn } from '@/components/ui';
import { formatINR } from '@/utils/format';

export default function AdminVariantsPage() {
  usePageMeta('Product Variants');
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminInventory(),
    queryFn: inventoryApi.listInventory,
  });

  const columns: DataTableColumn<InventoryItemRow>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs font-semibold">{r.variant.sku}</span> },
    { key: 'product', header: 'Product', render: (r) => r.productName },
    { key: 'variant', header: 'Variant', render: (r) => r.variant.name },
    { key: 'price', header: 'Price', render: (r) => <span className="font-mono">{formatINR(r.variant.price)}</span> },
    {
      key: 'stock',
      header: 'Stock',
      render: (r) => (
        <Badge variant={r.variant.stockQuantity <= r.variant.lowStockThreshold ? 'danger' : 'success'}>
          {r.variant.stockQuantity} units
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <Link to={`/admin/products/${r.productId}/edit`}>
          <Button size="sm" variant="outline">Edit Product</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Product Variants &amp; SKUs</h1>
        <p className="text-sm text-ink-secondary">Variant-level SKU pricing and availability matrix.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.variant.id} isLoading={isLoading} />
    </div>
  );
}
