import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, type InventoryItemRow } from '@/services/inventory.api';
import { queryKeys } from '@/lib/query-client';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Input, Modal, Select, type DataTableColumn } from '@/components/ui';
import type { StockMovement } from '@/types/entities';

export default function AdminInventoryPage() {
  usePageMeta('Admin Inventory');
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUIStore((s) => s.pushToast);

  const [selected, setSelected] = useState<InventoryItemRow | null>(null);
  const [delta, setDelta] = useState('10');
  const [reason, setReason] = useState<StockMovement['reason']>('RESTOCK');

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminInventory(),
    queryFn: inventoryApi.listInventory,
  });

  const adjustMutation = useMutation({
    mutationFn: inventoryApi.adjustStock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminInventory() });
      qc.invalidateQueries({ queryKey: ['admin', 'stock-movements'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminAnalytics('30d') });
      setSelected(null);
      pushToast({ type: 'success', title: 'Stock updated' });
    },
  });

  const columns: DataTableColumn<InventoryItemRow>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.variant.sku}</span> },
    { key: 'product', header: 'Product', render: (r) => r.productName },
    { key: 'variant', header: 'Variant', render: (r) => r.variant.name },
    {
      key: 'stock',
      header: 'Available',
      render: (r) => (
        <Badge
          variant={
            r.variant.stockQuantity === 0
              ? 'danger'
              : r.variant.stockQuantity <= r.variant.lowStockThreshold
                ? 'warning'
                : 'success'
          }
        >
          {r.variant.stockQuantity} in stock
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Adjust',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(r)}>
          Adjust Stock
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Inventory Control</h1>
        <p className="text-sm text-ink-secondary">Monitor low-stock thresholds and record manual adjustments.</p>
      </div>

      <DataTable columns={columns} data={data} rowKey={(r) => r.variant.id} isLoading={isLoading} />

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Adjust Stock · ${selected?.variant.sku ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!selected) return;
            adjustMutation.mutate({
              variantId: selected.variant.id,
              delta: Number(delta),
              reason,
              actorName: user?.fullName ?? 'Admin',
            });
          }}
          className="space-y-4"
        >
          <p className="text-sm text-ink-secondary">
            Current quantity for <strong>{selected?.productName}</strong> ({selected?.variant.name}):{' '}
            <strong>{selected?.variant.stockQuantity}</strong>
          </p>
          <Input
            label="Quantity Change (+ to restock, - to deduct)"
            type="number"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
          />
          <Select
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as StockMovement['reason'])}
            options={[
              { label: 'Restock Delivery', value: 'RESTOCK' },
              { label: 'Manual Audit Adjustment', value: 'MANUAL_ADJUSTMENT' },
              { label: 'Return Restock', value: 'RETURN_RESTOCK' },
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" isLoading={adjustMutation.isPending}>Apply Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
