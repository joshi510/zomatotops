import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { Address, CartItem, Order, ShippingMethod } from '@/types/entities';
import { computeCartSummary } from './cart.api';
import { mapBackendOrder, type BackendOrder } from './mappers';
import { delay, mockDb } from './mock-db';

export interface CreateOrderPayload {
  userId: string;
  customerName: string;
  customerEmail: string;
  address: Address;
  shippingMethodId: string;
  paymentMethod: 'RAZORPAY' | 'COD';
  couponCode?: string | null;
  items: CartItem[];
}

export const checkoutApi = {
  async getShippingMethods(): Promise<ShippingMethod[]> {
    await delay(100);
    return mockDb.shippingMethods;
  },

  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<BackendOrder>('/orders', {
        customer_name: payload.address.fullName || payload.customerName,
        email: payload.customerEmail,
        phone: payload.address.phone,
        shipping_address: `${payload.address.line1}${payload.address.line2 ? `, ${payload.address.line2}` : ''}`,
        city: payload.address.city,
        state: payload.address.state,
        postal_code: payload.address.postalCode,
        payment_method:
          payload.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Manual / Future Gateway',
        items: payload.items.map((item) => ({
          product_id: Number(item.productId),
          quantity: item.quantity,
        })),
      });
      return mapBackendOrder(data);
    }

    await delay(300);
    const method =
      mockDb.shippingMethods.find((m) => m.id === payload.shippingMethodId) ??
      mockDb.shippingMethods[0];
    const subtotalRaw = payload.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const shippingCost =
      method.freeOverAmount && subtotalRaw >= method.freeOverAmount ? 0 : method.cost;
    const summary = computeCartSummary(payload.items, payload.couponCode, shippingCost);

    const order: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `AUR-2026-${Math.floor(1050 + Math.random() * 8900)}`,
      userId: payload.userId,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      status: payload.paymentMethod === 'COD' ? 'CONFIRMED' : 'PENDING',
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      paymentMethod: payload.paymentMethod,
      shippingAddress: payload.address,
      shippingMethodName: method.name,
      subtotal: summary.subtotal,
      discountAmount: summary.discountAmount,
      shippingAmount: summary.shippingEstimate,
      taxAmount: summary.taxAmount,
      grandTotal: summary.grandTotal,
      couponCode: summary.couponCode ?? undefined,
      items: payload.items.map((item, idx) => ({
        id: `oi-${Date.now()}-${idx}`,
        productId: item.productId,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        imageUrl: item.imageUrl,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.unitPrice * item.quantity,
      })),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          status: 'ORDER_PLACED',
          note:
            payload.paymentMethod === 'COD'
              ? 'Cash on Delivery order confirmed.'
              : 'Order initialized; awaiting payment confirmation.',
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    mockDb.orders.unshift(order);
    return order;
  },
};
