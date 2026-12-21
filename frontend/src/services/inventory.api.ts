import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { ProductVariant, StockMovement } from '@/types/entities';
import { delay, mockDb } from './mock-db';

export interface InventoryItemRow {
  variant: ProductVariant;
  productId: string;
  productName: string;
  categoryName: string;
}

export const inventoryApi = {
  async listInventory(): Promise<InventoryItemRow[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<
        {
          id: number;
          name: string;
          sku: string;
          category_name?: string;
          stock_quantity: number;
          is_active: boolean;
        }[]
      >('/admin/inventory');
      return data.map((row) => ({
        productId: String(row.id),
        productName: row.name,
        categoryName: row.category_name ?? 'Collection',
        variant: {
          id: String(row.id),
          productId: String(row.id),
          sku: row.sku,
          name: 'Primary Stock',
          attributes: {},
          price: 0,
          stockQuantity: row.stock_quantity,
          lowStockThreshold: 5,
          isActive: row.is_active,
        },
      }));
    }

    await delay(160);
    const rows: InventoryItemRow[] = [];
    for (const prod of mockDb.products) {
      for (const variant of prod.variants) {
        rows.push({
          variant,
          productId: prod.id,
          productName: prod.name,
          categoryName: prod.categoryName,
        });
      }
    }
    return rows;
  },

  async adjustStock(payload: {
    variantId: string;
    delta: number;
    reason: StockMovement['reason'];
    actorName: string;
  }): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.post(`/admin/inventory/${payload.variantId}/adjust`, {
        quantity_delta: payload.delta,
        movement_type: payload.reason,
        reference: `Adjusted by ${payload.actorName}`,
      });
      return;
    }

    await delay(200);
    for (const prod of mockDb.products) {
      const variant = prod.variants.find((v) => v.id === payload.variantId);
      if (variant) {
        variant.stockQuantity = Math.max(0, variant.stockQuantity + payload.delta);
        mockDb.stockMovements.unshift({
          id: `mov-${Date.now()}`,
          variantId: variant.id,
          sku: variant.sku,
          productName: prod.name,
          variantName: variant.name,
          delta: payload.delta,
          reason: payload.reason,
          actorName: payload.actorName,
          createdAt: new Date().toISOString(),
        });
        break;
      }
    }
  },

  async listMovements(): Promise<StockMovement[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<
        {
          id: number;
          product_id: number;
          product_name?: string;
          product_sku?: string;
          quantity: number;
          movement_type: string;
          reference?: string;
          created_at: string;
        }[]
      >('/admin/inventory/movements');
      return data.map((m) => ({
        id: String(m.id),
        variantId: String(m.product_id),
        sku: m.product_sku ?? '-',
        productName: m.product_name ?? 'Product',
        variantName: 'Primary',
        delta: m.quantity,
        reason: (m.movement_type as StockMovement['reason']) ?? 'MANUAL_ADJUSTMENT',
        actorName: m.reference ?? 'System',
        createdAt: m.created_at,
      }));
    }

    await delay(140);
    return [...mockDb.stockMovements];
  },
};
