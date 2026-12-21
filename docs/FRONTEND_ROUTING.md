# Frontend Routing & Navigation Architecture

## 1. Router Strategy

- Implemented with React Router DOM (`createBrowserRouter`) inside `src/app/router/AppRouter.tsx`.
- Every page component is wrapped in `React.lazy(...)` + `<Suspense fallback={<PageSkeleton />}>` and protected by a route-level `<ErrorBoundary />` so failures isolate cleanly.
- Scroll restoration resets scroll to `(0, 0)` on pathname changes and preserves query parameters for filterable views.
- Every route updates document `<title>` and `<meta name="description">` via `usePageMeta()`.

---

## 2. Route Guard Hierarchy

| Guard Component | Allowed Users | Failure Behavior |
|---|---|---|
| `PublicRoute` | Everyone (unauthenticated & authenticated) | Renders normally |
| `PublicOnlyRoute` | Unauthenticated visitors only (`/login`, `/register`, etc.) | Redirects authenticated `CUSTOMER` → `/`, `ADMIN`/`STAFF` → `/admin` |
| `ProtectedRoute` | Any authenticated user (`CUSTOMER`, `ADMIN`, `STAFF`) | Redirects to `/login?redirect=<encodedPath>` preserving intended destination |
| `RoleGuard` | `allowedRoles` (`['ADMIN', 'STAFF']` or `['ADMIN']` for staff/settings) | Unauthenticated → `/login`; Authenticated without permission → `/unauthorized` (403 view) |

---

## 3. Complete Route Map

### A. Public & Storefront Routes (`CustomerLayout` / `AuthLayout`)

| Path | Page Component | Layout | Guard | Notes |
|---|---|---|---|---|
| `/` | `HomePage` | `CustomerLayout` | Public | Announcement, Hero, Categories, Featured/Trending/Best Sellers, Testimonials, Newsletter |
| `/products` | `ProductListingPage` | `CustomerLayout` | Public | Full catalog with query-synced filters (`?category=&brand=&minPrice=&maxPrice=&rating=&inStock=&sort=&page=`) |
| `/products/:slug` | `ProductDetailsPage` | `CustomerLayout` | Public | Gallery, SKU, variants, stock, reviews, related & recently viewed |
| `/categories/:slug` | `ProductListingPage` | `CustomerLayout` | Public | Pre-scoped catalog listing for category/subcategory slug |
| `/search` | `ProductListingPage` | `CustomerLayout` | Public | Search results view synced with `?q=` |
| `/cart` | `CartPage` | `CustomerLayout` | Public* | *Supports guest local cart; clicking "Proceed to Checkout" triggers auth if unauthenticated |
| `/wishlist` | `WishlistPage` | `CustomerLayout` | Public* | *Supports guest local wishlist synced on sign-in |
| `/login` | `LoginPage` | `AuthLayout` | `PublicOnlyRoute` | Email/password login + redirect handling |
| `/register` | `RegisterPage` | `AuthLayout` | `PublicOnlyRoute` | Account creation with Zod validation |
| `/forgot-password` | `ForgotPasswordPage` | `AuthLayout` | `PublicOnlyRoute` | Sends password reset request |
| `/reset-password` | `ResetPasswordPage` | `AuthLayout` | `PublicOnlyRoute` | Reads `?token=` and sets new password |
| `/verify-email` | `VerifyEmailPage` | `AuthLayout` | Public | Verifies email token from `?token=` |

### B. Authenticated Customer Routes (`CustomerLayout` + `ProtectedRoute`)

| Path | Page Component | Notes |
|---|---|---|
| `/checkout` | `CheckoutPage` | 4-step checkout (Address → Shipping → Payment → Review) |
| `/orders` | `OrdersHistoryPage` | Paginated order list with status filters |
| `/orders/confirmation/:orderId` | `OrderConfirmationPage` | Post-payment success/pending summary & tracking link |
| `/orders/:id` | `OrderDetailsPage` | Items, address snapshot, payment summary, shipment timeline, cancel/return actions |
| `/profile` | `ProfilePage` | Personal info + password management + quick links |
| `/profile/addresses` | `AddressBookPage` | Add, edit, delete, and set default delivery addresses |

### C. Admin & Staff Routes (`AdminLayout` + `RoleGuard`)

| Path | Page Component | Allowed Roles |
|---|---|---|
| `/admin` | `AdminDashboardPage` | `ADMIN`, `STAFF` |
| `/admin/products` | `AdminProductsPage` | `ADMIN`, `STAFF` |
| `/admin/products/create` | `AdminProductCreatePage` | `ADMIN` |
| `/admin/products/:id/edit` | `AdminProductEditPage` | `ADMIN` |
| `/admin/categories` | `AdminCategoriesPage` | `ADMIN` |
| `/admin/brands` | `AdminBrandsPage` | `ADMIN` |
| `/admin/variants` | `AdminVariantsPage` | `ADMIN` |
| `/admin/inventory` | `AdminInventoryPage` | `ADMIN`, `STAFF` |
| `/admin/stock-movements` | `AdminStockMovementsPage` | `ADMIN`, `STAFF` |
| `/admin/orders` | `AdminOrdersPage` | `ADMIN`, `STAFF` |
| `/admin/orders/:id` | `AdminOrderDetailsPage` | `ADMIN`, `STAFF` |
| `/admin/customers` | `AdminCustomersPage` | `ADMIN` |
| `/admin/coupons` | `AdminCouponsPage` | `ADMIN` |
| `/admin/reviews` | `AdminReviewsPage` | `ADMIN`, `STAFF` |
| `/admin/payments` | `AdminPaymentsPage` | `ADMIN` |
| `/admin/shipments` | `AdminShipmentsPage` | `ADMIN`, `STAFF` |
| `/admin/returns` | `AdminReturnsPage` | `ADMIN`, `STAFF` |
| `/admin/banners` | `AdminBannersPage` | `ADMIN` |
| `/admin/analytics` | `AdminAnalyticsPage` | `ADMIN` |
| `/admin/staff` | `AdminStaffPage` | `ADMIN` |
| `/admin/settings` | `AdminSettingsPage` | `ADMIN` |

### D. Fallback & Error Routes
- `/unauthorized` → `UnauthorizedPage` (403)
- `*` → `NotFoundPage` (404 with navigation back to `/` or `/products`)
