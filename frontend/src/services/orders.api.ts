import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { Order, ReturnRequest } from '@/types/entities';
import { mapBackendOrder, type BackendOrder } from './mappers';
import { delay, mockDb } from './mock-db';

export const ordersApi = {
  async listMyOrders(userId: string): Promise<Order[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendOrder[]>('/orders/my');
      return data.map(mapBackendOrder);
    }
    await delay(180);
    return mockDb.orders.filter((o) => o.userId === userId || userId === 'usr-cust-1');
  },

  async getById(orderId: string): Promise<Order> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendOrder>(`/admin/orders/${orderId}`).catch(async () => {
        const my = await axiosClient.get<BackendOrder[]>('/orders/my');
        const found = my.data.find((o) => String(o.id) === orderId || o.order_number === orderId);
        if (!found) throw new Error('Order not found.');
        return { data: found };
      });
      return mapBackendOrder(data);
    }
    await delay(140);
    const order = mockDb.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    return order;
  },

  async requestCancellation(orderId: string, reason: string): Promise<Order> {
    if (!ENV.USE_MOCK_API) {
      const order = await ordersApi.getById(orderId);
      const { data } = await axiosClient.post<BackendOrder>(`/orders/${order.orderNumber}/cancel`);
      return mapBackendOrder(data);
    }
    await delay(220);
    const order = mockDb.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    if (order.status === 'DELIVERED') {
      throw new Error('Delivered orders cannot be cancelled; please submit a return request.');
    }
    order.status = 'CANCELLED';
    order.timeline.push({
      id: `tl-${Date.now()}`,
      status: 'CANCELLED',
      note: `Cancelled by customer: ${reason}`,
      timestamp: new Date().toISOString(),
    });
    return { ...order };
  },

  async requestReturn(orderId: string, reason: string): Promise<ReturnRequest> {
    await delay(220);
    const order = mockDb.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    order.status = 'RETURN_REQUESTED';
    order.timeline.push({
      id: `tl-${Date.now()}`,
      status: 'RETURN_REQUESTED',
      note: `Return requested: ${reason}`,
      timestamp: new Date().toISOString(),
    });
    const req: ReturnRequest = {
      id: `ret-${Date.now()}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      reason,
      refundAmount: order.grandTotal,
      status: 'REQUESTED',
      createdAt: new Date().toISOString(),
    };
    mockDb.returns.unshift(req);
    return req;
  },
};
