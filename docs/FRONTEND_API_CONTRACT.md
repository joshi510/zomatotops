# Frontend API Integration Contract & Mock Strategy

## 1. Centralized HTTP Client (`src/lib/axios.ts`)

- **Base URL**: Strictly configured via `import.meta.env.VITE_API_BASE_URL` (e.g., `http://localhost:8000/api/v1`).
- **Timeouts & Headers**: `timeout: 15000`, `Content-Type: application/json`, `Accept: application/json`.
- **Request Interceptor**: Injects `Authorization: Bearer <accessToken>` from `useAuthStore` when available.
- **Response Interceptor**:
  - Unwraps standard API payloads or preserves pagination metadata.
  - Handles `401 Unauthorized` with a **single-flight refresh token queue** (`POST /auth/refresh`) so concurrent failing requests wait on one refresh call instead of triggering multiple logouts.
  - Normalizes all error responses into a uniform `ApiError` shape:
    ```ts
    export interface ApiError {
      status: number;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    }
    ```

---

## 2. Clean Mock vs. Real API Switch (`VITE_USE_MOCK_API`)

```ts
// src/lib/env.ts
export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1',
  USE_MOCK_API: import.meta.env.VITE_USE_MOCK_API === 'true',
  RAZORPAY_KEY_ID: import.meta.env.VITE_RAZORPAY_KEY_ID ?? '',
} as const;
```

- Every service file under `src/services/` exports typed functions (e.g. `productsApi.list(params)`).
- Inside each service module, `ENV.USE_MOCK_API` selects either the real `axiosClient` call or the deterministic async mock adapter (with realistic artificial delay `250ms` for verifying skeleton loaders).
- **Rule**: Production builds set `VITE_USE_MOCK_API=false`. Real API failures surface cleanly to TanStack Query error states and `ErrorBoundary`/`Alert` UI—mock data is never silently returned as fallback when real API mode is active.

---

## 3. Core Shared TypeScript Contracts (`src/types/`)

```ts
export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>; // e.g., { Size: "M", Color: "Champagne Gold" }
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  basePrice: number;
  discountPercent: number;
  currency: 'INR';
  ratingAverage: number;
  reviewCount: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  images: { id: string; url: string; alt: string; isPrimary: boolean }[];
  variants: ProductVariant[];
  specifications: Record<string, string>;
  createdAt: string;
}
```

---

## 4. API Service Modules (`src/services/`)

*(Assumed REST endpoints under `/api/v1/` pending FastAPI backend implementation)*

| Service File | Key Methods & Assumed Endpoints |
|---|---|
| `auth.api.ts` | `login` (`POST /auth/login`), `register` (`POST /auth/register`), `logout` (`POST /auth/logout`), `refresh` (`POST /auth/refresh`), `forgotPassword` (`POST /auth/forgot-password`), `resetPassword` (`POST /auth/reset-password`), `verifyEmail` (`POST /auth/verify-email`), `me` (`GET /auth/me`) |
| `products.api.ts` | `list` (`GET /products`), `getBySlug` (`GET /products/:slug`), `getRelated` (`GET /products/:id/related`), `getReviews` (`GET /products/:id/reviews`), `createReview` (`POST /products/:id/reviews`) |
| `categories.api.ts` | `list` (`GET /categories`), `getBySlug` (`GET /categories/:slug`), `listBrands` (`GET /brands`), `getHomeBanners` (`GET /banners`) |
| `cart.api.ts` | `getCart` (`GET /cart`), `addItem` (`POST /cart/items`), `updateItem` (`PATCH /cart/items/:itemId`), `removeItem` (`DELETE /cart/items/:itemId`), `applyCoupon` (`POST /cart/coupon`), `removeCoupon` (`DELETE /cart/coupon`), `mergeGuestCart` (`POST /cart/merge`) |
| `wishlist.api.ts` | `getWishlist` (`GET /wishlist`), `addItem` (`POST /wishlist/items`), `removeItem` (`DELETE /wishlist/items/:productId`) |
| `checkout.api.ts` | `getShippingMethods` (`GET /checkout/shipping-methods`), `calculateSummary` (`POST /checkout/summary`), `validateCoupon` (`POST /coupons/validate`), `createOrder` (`POST /orders`) |
| `payments.api.ts` | `initiateRazorpay` (`POST /payments/initiate`), `verifySignature` (`POST /payments/verify`), `getPaymentStatus` (`GET /payments/:orderId`) |
| `orders.api.ts` | `listMyOrders` (`GET /orders`), `getOrderById` (`GET /orders/:id`), `getTracking` (`GET /orders/:id/tracking`), `requestCancel` (`POST /orders/:id/cancel`), `requestReturn` (`POST /orders/:id/return`) |
| `customers.api.ts` | `updateProfile` (`PATCH /customers/me`), `changePassword` (`POST /customers/me/change-password`), `listAddresses` (`GET /customers/me/addresses`), `createAddress` (`POST /customers/me/addresses`), `updateAddress` (`PATCH /customers/me/addresses/:id`), `deleteAddress` (`DELETE /customers/me/addresses/:id`) |
| `inventory.api.ts` | `listStock` (`GET /admin/inventory`), `adjustStock` (`POST /admin/inventory/adjust`), `listMovements` (`GET /admin/inventory/movements`), `listLowStock` (`GET /admin/inventory/low-stock`) |
| `admin.api.ts` | Dashboard KPIs & charts (`GET /admin/analytics/overview`, `GET /admin/analytics/sales-trends`), Products CRUD (`/admin/products`), Categories & Brands CRUD, Orders & Fulfillment updates (`PATCH /admin/orders/:id/status`), Customers, Coupons CRUD, Review moderation, Payments, Shipments, Returns/Refunds, Banners, Staff & Roles, Store Settings |

---

## 5. Secure Payment & Checkout Integration Flow

1. Frontend submits checkout payload (`addressId`, `shippingMethodId`, `couponCode`) to `ordersApi.createOrder` → receives backend-computed `orderId` and `finalPayableAmount` (never computed authoritatively on the client).
2. Frontend calls `paymentsApi.initiateRazorpay({ orderId })` → receives `{ razorpayOrderId, amount, currency, keyId }`.
3. Frontend opens Razorpay Checkout modal using `keyId` and `razorpayOrderId`.
4. Upon modal handler callback (`razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature`), frontend displays a verifying state and calls `paymentsApi.verifySignature(...)`.
5. Frontend navigates to `/orders/confirmation/:orderId` **only** using the backend-verified payment/order status returned by `/payments/verify` (or polls briefly if webhook confirmation is pending).

---

## 6. TanStack Query Cache & Invalidation Rules

- **Query Key Factory (`src/lib/query-client.ts`)**:
  - `['products', params]`, `['product', slug]`
  - `['categories']`, `['cart']`, `['wishlist']`
  - `['orders', params]`, `['order', id]`
  - `['admin', 'analytics', range]`, `['admin', 'products', params]`, `['admin', 'orders', params]`
- **Invalidations**:
  - `cart` mutations invalidate `['cart']`.
  - `createOrder` / `verifySignature` invalidates `['cart']`, `['orders']`, and `['products']`.
  - Admin product/inventory/order mutations invalidate both `['admin', ...]` and corresponding public storefront keys.
