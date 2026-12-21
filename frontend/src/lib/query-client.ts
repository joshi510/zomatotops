import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  products: (params?: unknown) => ['products', params] as const,
  product: (slug: string) => ['product', slug] as const,
  relatedProducts: (id: string) => ['product', id, 'related'] as const,
  productReviews: (id: string) => ['product', id, 'reviews'] as const,
  categories: () => ['categories'] as const,
  brands: () => ['brands'] as const,
  banners: () => ['banners'] as const,
  cart: () => ['cart'] as const,
  wishlist: () => ['wishlist'] as const,
  orders: (params?: unknown) => ['orders', params] as const,
  order: (id: string) => ['order', id] as const,
  addresses: () => ['addresses'] as const,
  adminAnalytics: (range?: string) => ['admin', 'analytics', range] as const,
  adminProducts: (params?: unknown) => ['admin', 'products', params] as const,
  adminOrders: (params?: unknown) => ['admin', 'orders', params] as const,
  adminInventory: (params?: unknown) => ['admin', 'inventory', params] as const,
  adminCustomers: () => ['admin', 'customers'] as const,
  adminCoupons: () => ['admin', 'coupons'] as const,
  adminReviews: () => ['admin', 'reviews'] as const,
  adminPayments: () => ['admin', 'payments'] as const,
  adminShipments: () => ['admin', 'shipments'] as const,
  adminReturns: () => ['admin', 'returns'] as const,
  adminStaff: () => ['admin', 'staff'] as const,
};
