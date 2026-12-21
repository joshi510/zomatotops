import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore } from '@/store/cart.store';
import { computeCartSummary } from '@/services/cart.api';
import type { CartItem } from '@/types/entities';

const SAMPLE_ITEM: CartItem = {
  id: 'prod-1-var-1a',
  productId: 'prod-1',
  productSlug: 'solis-merino-overshirt',
  productName: 'Solis Merino Wool Overshirt',
  variantId: 'var-1a',
  variantName: 'Charcoal / S',
  sku: 'AUR-APP-001-S-CHR',
  imageUrl: 'https://example.com/item.jpg',
  unitPrice: 8900,
  quantity: 1,
  maxStock: 3,
};

describe('Cart Store & Summary Calculations', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('adds items, increments quantity, and clamps to maxStock', () => {
    const store = useCartStore.getState();
    store.addItem(SAMPLE_ITEM);
    store.addItem({ ...SAMPLE_ITEM, quantity: 5 });

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
  });

  it('applies percentage coupon discount and free shipping threshold accurately', () => {
    const summary = computeCartSummary([SAMPLE_ITEM], 'AURELIA10');
    expect(summary.subtotal).toBe(8900);
    expect(summary.discountAmount).toBe(890);
    expect(summary.shippingEstimate).toBe(0);
    expect(summary.grandTotal).toBe(8010);
  });

  it('charges standard shipping under ₹7,500', () => {
    const lowItem = { ...SAMPLE_ITEM, unitPrice: 2450 };
    const summary = computeCartSummary([lowItem], null);
    expect(summary.shippingEstimate).toBe(199);
    expect(summary.grandTotal).toBe(2649);
  });
});
