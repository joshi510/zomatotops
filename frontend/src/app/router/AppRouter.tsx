import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Skeleton } from '@/components/ui';
import { ErrorBoundary } from '@/app/providers/ErrorBoundary';
import { ProtectedRoute, PublicOnlyRoute, RoleGuard } from './RouteGuards';
import { NotFoundPage, UnauthorizedPage } from './FallbackPages';

// Lazy-loaded Storefront Pages
const HomePage = lazy(() => import('@/features/home/HomePage'));
const ProductListingPage = lazy(() => import('@/features/products/ProductListingPage'));
const ProductDetailsPage = lazy(() => import('@/features/products/ProductDetailsPage'));
const CartPage = lazy(() => import('@/features/cart/CartPage'));
const WishlistPage = lazy(() => import('@/features/wishlist/WishlistPage'));
const CheckoutPage = lazy(() => import('@/features/checkout/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('@/features/orders/OrderConfirmationPage'));
const OrdersHistoryPage = lazy(() => import('@/features/orders/OrdersHistoryPage'));
const OrderDetailsPage = lazy(() => import('@/features/orders/OrderDetailsPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const AddressBookPage = lazy(() => import('@/features/profile/AddressBookPage'));

// Lazy-loaded Auth Pages
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'));

// Lazy-loaded Admin Pages
const AdminDashboardPage = lazy(() => import('@/features/admin/dashboard/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('@/features/admin/products/AdminProductsPage'));
const AdminProductFormPage = lazy(() => import('@/features/admin/products/AdminProductFormPage'));
const AdminCategoriesPage = lazy(() => import('@/features/admin/categories/AdminCategoriesPage'));
const AdminBrandsPage = lazy(() => import('@/features/admin/brands/AdminBrandsPage'));
const AdminVariantsPage = lazy(() => import('@/features/admin/inventory/AdminVariantsPage'));
const AdminInventoryPage = lazy(() => import('@/features/admin/inventory/AdminInventoryPage'));
const AdminStockMovementsPage = lazy(() => import('@/features/admin/inventory/AdminStockMovementsPage'));
const AdminOrdersPage = lazy(() => import('@/features/admin/orders/AdminOrdersPage'));
const AdminOrderDetailsPage = lazy(() => import('@/features/admin/orders/AdminOrderDetailsPage'));
const AdminCustomersPage = lazy(() => import('@/features/admin/customers/AdminCustomersPage'));
const AdminCouponsPage = lazy(() => import('@/features/admin/coupons/AdminCouponsPage'));
const AdminReviewsPage = lazy(() => import('@/features/admin/reviews/AdminReviewsPage'));
const AdminPaymentsPage = lazy(() => import('@/features/admin/payments/AdminPaymentsPage'));
const AdminShipmentsPage = lazy(() => import('@/features/admin/shipments/AdminShipmentsPage'));
const AdminReturnsPage = lazy(() => import('@/features/admin/returns/AdminReturnsPage'));
const AdminBannersPage = lazy(() => import('@/features/admin/banners/AdminBannersPage'));
const AdminAnalyticsPage = lazy(() => import('@/features/admin/analytics/AdminAnalyticsPage'));
const AdminStaffPage = lazy(() => import('@/features/admin/staff/AdminStaffPage'));
const AdminSettingsPage = lazy(() => import('@/features/admin/settings/AdminSettingsPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ErrorBoundary>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Customer Storefront */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductListingPage />} />
              <Route path="/products/:slug" element={<ProductDetailsPage />} />
              <Route path="/categories/:slug" element={<ProductListingPage />} />
              <Route path="/search" element={<ProductListingPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Authenticated Customer Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/orders" element={<OrdersHistoryPage />} />
                <Route path="/orders/confirmation/:orderId" element={<OrderConfirmationPage />} />
                <Route path="/orders/:id" element={<OrderDetailsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/addresses" element={<AddressBookPage />} />
              </Route>
            </Route>

            {/* Auth Pages */}
            <Route element={<AuthLayout />}>
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>
            </Route>

            {/* Admin & Staff Console */}
            <Route element={<RoleGuard allowedRoles={['ADMIN', 'STAFF']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/products" element={<AdminProductsPage />} />
                <Route path="/admin/variants" element={<AdminVariantsPage />} />
                <Route path="/admin/inventory" element={<AdminInventoryPage />} />
                <Route path="/admin/stock-movements" element={<AdminStockMovementsPage />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route path="/admin/orders/:id" element={<AdminOrderDetailsPage />} />
                <Route path="/admin/reviews" element={<AdminReviewsPage />} />
                <Route path="/admin/shipments" element={<AdminShipmentsPage />} />
                <Route path="/admin/returns" element={<AdminReturnsPage />} />

                {/* Admin-only Management Sections */}
                <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
                  <Route path="/admin/products/create" element={<AdminProductFormPage />} />
                  <Route path="/admin/products/:id/edit" element={<AdminProductFormPage />} />
                  <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                  <Route path="/admin/brands" element={<AdminBrandsPage />} />
                  <Route path="/admin/customers" element={<AdminCustomersPage />} />
                  <Route path="/admin/coupons" element={<AdminCouponsPage />} />
                  <Route path="/admin/payments" element={<AdminPaymentsPage />} />
                  <Route path="/admin/banners" element={<AdminBannersPage />} />
                  <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                  <Route path="/admin/staff" element={<AdminStaffPage />} />
                  <Route path="/admin/settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
