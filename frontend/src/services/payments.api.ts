import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { ApiResponse } from '@/types/api';
import type { Order } from '@/types/entities';
import { delay, mockDb } from './mock-db';

export interface RazorpayInitResponse {
  razorpayOrderId: string;
  amount: number;
  currency: 'INR';
  keyId: string;
}

export const paymentsApi = {
  async initiateRazorpay(orderId: string): Promise<RazorpayInitResponse> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<ApiResponse<RazorpayInitResponse>>(
        '/payments/initiate',
        { orderId }
      );
      return data.data;
    }
    await delay(200);
    const order = mockDb.orders.find((o) => o.id === orderId);
    return {
      razorpayOrderId: `order_rzp_${Date.now()}`,
      amount: (order?.grandTotal ?? 0) * 100,
      currency: 'INR',
      keyId: ENV.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
    };
  },

  async verifyPayment(payload: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<Order> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<ApiResponse<Order>>('/payments/verify', payload);
      return data.data;
    }
    await delay(300);
    const order = mockDb.orders.find((o) => o.id === payload.orderId);
    if (!order) throw new Error('Order not found for payment verification.');

    order.paymentStatus = 'PAID';
    order.status = 'CONFIRMED';
    order.timeline.push({
      id: `tl-${Date.now()}`,
      status: 'PAYMENT_VERIFIED',
      note: `Razorpay payment ${payload.razorpayPaymentId} verified on backend.`,
      timestamp: new Date().toISOString(),
    });

    mockDb.payments.unshift({
      id: `pay-${Date.now()}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      provider: 'RAZORPAY',
      providerPaymentId: payload.razorpayPaymentId,
      amount: order.grandTotal,
      status: 'PAID',
      createdAt: new Date().toISOString(),
    });

    return { ...order };
  },
};
