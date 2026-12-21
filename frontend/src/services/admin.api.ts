import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type {
  Banner,
  Brand,
  Category,
  Coupon,
  Order,
  PaymentRecord,
  Product,
  ProductReview,
  ReturnRequest,
  ShipmentRecord,
  User,
} from '@/types/entities';
import type { FulfillmentStatus, OrderStatus, ReturnStatus, UserRole } from '@/types/enums';
import {
  mapBackendCategory,
  mapBackendOrder,
  mapBackendProduct,
  mapBackendReview,
  mapBackendUser,
  type BackendCategory,
  type BackendOrder,
  type BackendProduct,
  type BackendReview,
  type BackendUser,
} from './mappers';
import { delay, mockDb } from './mock-db';

export interface AdminOverviewStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  lowStockCount: number;
  revenueTrend: { month: string; revenue: number; orders: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
  topProducts: { id: string; name: string; sales: number; revenue: number }[];
  recentOrders: Order[];
  lowStockAlerts: { sku: string; productName: string; variantName: string; stock: number }[];
}

export const adminApi = {
  async getAnalyticsOverview(): Promise<AdminOverviewStats> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<{
        total_products: number;
        total_categories: number;
        total_orders: number;
        total_customers: number;
        total_revenue: number;
        pending_orders: number;
        low_stock_products: { id: number; name: string; sku: string; stock_quantity: number }[];
        recent_orders: BackendOrder[];
      }>('/admin/dashboard');

      return {
        totalRevenue: data.total_revenue,
        totalOrders: data.total_orders,
        totalCustomers: data.total_customers,
        totalProducts: data.total_products,
        pendingOrders: data.pending_orders,
        lowStockCount: data.low_stock_products.length,
        revenueTrend: [{ month: 'Current', revenue: data.total_revenue, orders: data.total_orders }],
        orderStatusBreakdown: [{ status: 'Pending', count: data.pending_orders }],
        topProducts: [],
        recentOrders: data.recent_orders.map(mapBackendOrder),
        lowStockAlerts: data.low_stock_products.map((p) => ({
          sku: p.sku,
          productName: p.name,
          variantName: 'Primary',
          stock: p.stock_quantity,
        })),
      };
    }

    await delay(220);
    const lowStockAlerts: AdminOverviewStats['lowStockAlerts'] = [];
    for (const p of mockDb.products) {
      for (const v of p.variants) {
        if (v.stockQuantity <= v.lowStockThreshold) {
          lowStockAlerts.push({
            sku: v.sku,
            productName: p.name,
            variantName: v.name,
            stock: v.stockQuantity,
          });
        }
      }
    }
    const totalRevenue =
      482500 + mockDb.orders.reduce((sum, o) => sum + (o.paymentStatus === 'PAID' ? o.grandTotal : 0), 0);

    return {
      totalRevenue,
      totalOrders: 148 + mockDb.orders.length,
      totalCustomers: 92 + mockDb.users.filter((u) => u.role === 'CUSTOMER').length,
      totalProducts: mockDb.products.length,
      pendingOrders: mockDb.orders.filter((o) => o.status === 'PENDING' || o.status === 'PROCESSING').length,
      lowStockCount: lowStockAlerts.length,
      revenueTrend: [
        { month: 'Jul', revenue: 185000, orders: 19 },
        { month: 'Aug', revenue: 242000, orders: 26 },
        { month: 'Sep', revenue: 218000, orders: 22 },
        { month: 'Oct', revenue: 315000, orders: 34 },
        { month: 'Nov', revenue: 389000, orders: 41 },
        { month: 'Dec', revenue: 468000, orders: 49 },
      ],
      orderStatusBreakdown: [
        { status: 'Delivered', count: 94 },
        { status: 'Shipped', count: 28 },
        { status: 'Processing', count: 15 },
        { status: 'Pending', count: 8 },
        { status: 'Cancelled', count: 6 },
      ],
      topProducts: [
        { id: 'prod-2', name: 'Vesper Studio ANC Headphones', sales: 42, revenue: 1049580 },
        { id: 'prod-1', name: 'Solis Merino Wool Overshirt', sales: 56, revenue: 498400 },
        { id: 'prod-3', name: 'Kanso Full-Grain Tote', sales: 29, revenue: 420500 },
        { id: 'prod-7', name: 'Hinoki & Smoked Cedar Candle', sales: 88, revenue: 215600 },
      ],
      recentOrders: mockDb.orders.slice(0, 5),
      lowStockAlerts,
    };
  },

  async listAllProducts(): Promise<Product[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendProduct[]>('/admin/products');
      return data.map(mapBackendProduct);
    }
    await delay(160);
    return [...mockDb.products];
  },

  async getProductById(id: string): Promise<Product> {
    if (!ENV.USE_MOCK_API) {
      const all = await adminApi.listAllProducts();
      const found = all.find((p) => p.id === id);
      if (!found) throw new Error('Product not found.');
      return found;
    }
    await delay(140);
    const prod = mockDb.products.find((p) => p.id === id);
    if (!prod) throw new Error('Product not found.');
    return prod;
  },

  async upsertProduct(
    payload: Omit<Product, 'id' | 'createdAt' | 'ratingAverage' | 'reviewCount'> & { id?: string }
  ): Promise<Product> {
    if (!ENV.USE_MOCK_API) {
      const body = {
        name: payload.name,
        slug: payload.slug,
        description: payload.description,
        short_description: payload.shortDescription,
        sku: payload.variants[0]?.sku ?? `AUR-${Date.now()}`,
        category_id: Number(payload.categoryId),
        price: payload.compareAtPrice ?? payload.basePrice,
        discount_price: payload.compareAtPrice ? payload.basePrice : null,
        stock_quantity: payload.variants.reduce((s, v) => s + v.stockQuantity, 0),
        is_active: payload.status === 'ACTIVE',
        is_new_arrival: true,
        image_urls: payload.images.map((i) => i.url).filter((u) => !u.startsWith('blob:') && !u.startsWith('data:')),
      };
      const { data } = payload.id
        ? await axiosClient.put<BackendProduct>(`/admin/products/${payload.id}`, body)
        : await axiosClient.post<BackendProduct>('/admin/products', body);
      return mapBackendProduct(data);
    }

    await delay(240);
    if (payload.id) {
      const idx = mockDb.products.findIndex((p) => p.id === payload.id);
      if (idx >= 0) {
        mockDb.products[idx] = { ...mockDb.products[idx], ...payload };
        return mockDb.products[idx];
      }
    }
    const created: Product = {
      ...payload,
      id: `prod-${Date.now()}`,
      ratingAverage: 5.0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };
    mockDb.products.unshift(created);
    return created;
  },

  async deleteProduct(id: string): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.delete(`/admin/products/${id}`);
      return;
    }
    await delay(160);
    mockDb.products = mockDb.products.filter((p) => p.id !== id);
  },

  async listCategories(): Promise<Category[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendCategory[]>('/admin/categories');
      return data.map(mapBackendCategory);
    }
    await delay(120);
    return [...mockDb.categories];
  },

  async createCategory(payload: Omit<Category, 'id' | 'productCount'>): Promise<Category> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<BackendCategory>('/admin/categories', {
        name: payload.name,
        slug: payload.slug,
        description: payload.description,
        is_active: payload.isActive,
      });
      return mapBackendCategory(data);
    }
    await delay(180);
    const created: Category = { ...payload, id: `cat-${Date.now()}`, productCount: 0 };
    mockDb.categories.push(created);
    return created;
  },

  async listBrands(): Promise<Brand[]> {
    await delay(120);
    return [...mockDb.brands];
  },

  async createBrand(payload: Omit<Brand, 'id'>): Promise<Brand> {
    await delay(160);
    const created: Brand = { ...payload, id: `brand-${Date.now()}` };
    mockDb.brands.push(created);
    return created;
  },

  async listAllOrders(): Promise<Order[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendOrder[]>('/admin/orders');
      return data.map(mapBackendOrder);
    }
    await delay(160);
    return [...mockDb.orders];
  },

  async updateOrderStatus(
    orderId: string,
    payload: { status: OrderStatus; fulfillmentStatus: FulfillmentStatus; trackingNumber?: string }
  ): Promise<Order> {
    if (!ENV.USE_MOCK_API) {
      const titleMap: Record<OrderStatus, string> = {
        PENDING: 'Pending',
        CONFIRMED: 'Confirmed',
        PROCESSING: 'Processing',
        SHIPPED: 'Shipped',
        DELIVERED: 'Delivered',
        CANCELLED: 'Cancelled',
        RETURN_REQUESTED: 'Confirmed',
      };
      const { data } = await axiosClient.put<BackendOrder>(`/admin/orders/${orderId}/status`, {
        order_status: titleMap[payload.status],
      });
      return mapBackendOrder(data);
    }

    await delay(200);
    const order = mockDb.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    order.status = payload.status;
    order.fulfillmentStatus = payload.fulfillmentStatus;
    if (payload.trackingNumber) order.trackingNumber = payload.trackingNumber;
    order.timeline.push({
      id: `tl-${Date.now()}`,
      status: payload.status,
      note: `Admin updated order to ${payload.status} (${payload.fulfillmentStatus}).`,
      timestamp: new Date().toISOString(),
    });
    return { ...order };
  },

  async listCustomers(): Promise<User[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendUser[]>('/admin/customers');
      return data.map(mapBackendUser);
    }
    await delay(140);
    return mockDb.users.filter((u) => u.role === 'CUSTOMER');
  },

  async toggleUserStatus(userId: string): Promise<User> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.patch<BackendUser>(`/admin/customers/${userId}/toggle`);
      return mapBackendUser(data);
    }
    await delay(160);
    const user = mockDb.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    user.status = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    return { ...user };
  },

  async listCoupons(): Promise<Coupon[]> {
    await delay(120);
    return [...mockDb.coupons];
  },

  async createCoupon(payload: Omit<Coupon, 'id' | 'usedCount'>): Promise<Coupon> {
    await delay(180);
    const created: Coupon = { ...payload, id: `cpn-${Date.now()}`, usedCount: 0 };
    mockDb.coupons.unshift(created);
    return created;
  },

  async listReviews(): Promise<ProductReview[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendReview[]>('/admin/reviews');
      return data.map(mapBackendReview);
    }
    await delay(120);
    return [...mockDb.reviews];
  },

  async moderateReview(reviewId: string, status: 'APPROVED' | 'REJECTED'): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.put(`/admin/reviews/${reviewId}/approval`, {
        is_approved: status === 'APPROVED',
      });
      return;
    }
    await delay(150);
    const review = mockDb.reviews.find((r) => r.id === reviewId);
    if (review) review.status = status;
  },

  async listPayments(): Promise<PaymentRecord[]> {
    await delay(120);
    return [...mockDb.payments];
  },

  async listShipments(): Promise<ShipmentRecord[]> {
    await delay(120);
    return [...mockDb.shipments];
  },

  async listReturns(): Promise<ReturnRequest[]> {
    await delay(120);
    return [...mockDb.returns];
  },

  async updateReturnStatus(returnId: string, status: ReturnStatus): Promise<void> {
    await delay(180);
    const req = mockDb.returns.find((r) => r.id === returnId);
    if (req) req.status = status;
  },

  async listBanners(): Promise<Banner[]> {
    await delay(120);
    return [...mockDb.banners];
  },

  async toggleBanner(bannerId: string): Promise<void> {
    await delay(140);
    const b = mockDb.banners.find((item) => item.id === bannerId);
    if (b) b.isActive = !b.isActive;
  },

  async listStaff(): Promise<User[]> {
    await delay(120);
    return mockDb.users.filter((u) => u.role === 'ADMIN' || u.role === 'STAFF');
  },

  async inviteStaff(payload: { fullName: string; email: string; role: UserRole }): Promise<User> {
    await delay(200);
    const created: User = {
      id: `usr-${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      role: payload.role,
      isVerified: true,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    mockDb.users.push(created);
    return created;
  },
};
