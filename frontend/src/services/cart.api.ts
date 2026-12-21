import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { ApiResponse } from '@/types/api';
import type { CartItem, CartSummary, Coupon } from '@/types/entities';
import { delay, mockDb } from './mock-db';

export function computeCartSummary(
  items: CartItem[],
  couponCode?: string | null,
  shippingCostOverride?: number
): CartSummary {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  let discountAmount = 0;

  if (couponCode) {
    const coupon = mockDb.coupons.find(
      (c) => c.code.toUpperCase() === couponCode.toUpperCase() && c.isActive
    );
    if (coupon && subtotal >= coupon.minOrderAmount) {
      if (coupon.type === 'PERCENTAGE') {
        const raw = Math.round((subtotal * coupon.value) / 100);
        discountAmount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
      } else {
        discountAmount = coupon.value;
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingEstimate =
    shippingCostOverride !== undefined
      ? shippingCostOverride
      : subtotal === 0 || discountedSubtotal >= 7500
        ? 0
        : 199;
  const taxAmount = Math.round(discountedSubtotal * 0.12);
  const grandTotal = discountedSubtotal + shippingEstimate;

  return {
    items,
    subtotal,
    couponCode: discountAmount > 0 ? couponCode : null,
    discountAmount,
    shippingEstimate,
    taxAmount,
    grandTotal,
  };
}

export const cartApi = {
  async validateCoupon(code: string, subtotal: number): Promise<Coupon> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<ApiResponse<Coupon>>('/coupons/validate', {
        code,
        subtotal,
      });
      return data.data;
    }
    await delay(180);
    const coupon = mockDb.coupons.find(
      (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.isActive
    );
    if (!coupon) throw new Error('Invalid or expired coupon code. Try AURELIA10 or WELCOME500.');
    if (subtotal < coupon.minOrderAmount) {
      throw new Error(`Minimum order amount of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required.`);
    }
    return coupon;
  },
};
