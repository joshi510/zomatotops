import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '@/services/inventory.api';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, DataTable, type DataTableColumn } from '@/components/ui';
import type { StockMovement } from '@/types/entities';
import { formatDateTime } from '@/utils/format';

export default function AdminStockMovementsPage() {
  usePageMeta('Stock Movements');
  const { data = [], isLoading } = useQuery({
    queryKey: ['admin', 'stock-movements'],
    queryFn: inventoryApi.listMovements,
  });

  const columns: DataTableColumn<StockMovement>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'prod', header: 'Product', render: (r) => `${r.productName} (${r.variantName})` },
    {
      key: 'delta',
      header: 'Change',
      render: (r) => (
        <Badge variant={r.delta > 0 ? 'success' : 'warning'}>
          {r.delta > 0 ? `+${r.delta}` : r.delta}
        </Badge>
      ),
    },
    { key: 'reason', header: 'Reason', render: (r) => r.reason },
    { key: 'actor', header: 'Actor', render: (r) => r.actorName },
    { key: 'date', header: 'Timestamp', render: (r) => <span className="text-xs text-ink-muted">{formatDateTime(r.createdAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Inventory Audit Trail</h1>
        <p className="text-sm text-ink-secondary">Immutable stock movement ledger across variants.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
