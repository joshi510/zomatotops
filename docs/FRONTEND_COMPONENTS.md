# Frontend Component & Design System Catalog

## 1. Core UI Primitives (`src/components/ui/`)

Every primitive is strictly typed, accessible (keyboard + ARIA), and domain-agnostic.

| Component | Variants / Props | Key States & Accessibility |
|---|---|---|
| `Button` | `variant`: `primary \| secondary \| outline \| ghost \| danger \| accent`<br>`size`: `sm \| md \| lg \| icon`<br>`isLoading`, `leftIcon`, `rightIcon` | Focus-visible ring, `disabled` + `aria-busy` spinner lock during mutations |
| `Input` | `label`, `error`, `hint`, `leftAddon`, `rightAddon`, `type` (incl. password toggle) | Associated `<label htmlFor>`, `aria-invalid`, `aria-describedby` for error text |
| `Select` | `label`, `options`, `placeholder`, `error`, `disabled` | Accessible native or custom listbox with keyboard navigation |
| `Textarea` | `label`, `rows`, `maxLength`, `showCount`, `error` | Character counter + inline Zod error binding |
| `Checkbox` | `label`, `description`, `checked`, `indeterminate`, `error` | Accessible click target (`min 44px` wrapper on mobile) |
| `Radio` / `RadioGroup` | `options`, `value`, `onChange`, `orientation` | Arrow-key roving focus |
| `Modal` | `isOpen`, `onClose`, `title`, `size`: `sm \| md \| lg \| xl`, `footer` | Focus trap, `Escape` to close, `aria-modal="true"`, backdrop click guard |
| `Drawer` | `isOpen`, `onClose`, `side`: `left \| right`, `title`, `footer` | Used for mobile filter drawer, mobile nav, quick cart drawer |
| `Dropdown` | `trigger`, `items`, `align`: `left \| right` | Keyboard arrow navigation, `Escape` dismiss, outside-click close |
| `Tooltip` | `content`, `placement`: `top \| bottom \| left \| right` | Hover + focus trigger with `role="tooltip"` |
| `Tabs` | `items`, `activeKey`, `onChange`, `variant`: `underline \| pill` | Full `role="tablist"` / `role="tab"` / `role="tabpanel"` semantics |
| `Badge` | `variant`: `neutral \| success \| warning \| danger \| info \| accent` | Used for order/payment/stock status & product discount tags |
| `Card` | `padding`: `none \| sm \| md \| lg`, `hoverable`, `bordered` | Consistent border radius and subtle elevation |
| `DataTable` | `columns`, `data`, `isLoading`, `sortBy`, `onSort`, `rowKey`, `emptyState`, `selection` | Responsive horizontal scroll container + sticky header + skeleton rows |
| `Pagination` | `page`, `totalPages`, `onPageChange`, `totalItems`, `pageSize` | Accessible `aria-current="page"` and mobile compact layout |
| `Breadcrumb` | `items: { label, to? }[]` | `<nav aria-label="Breadcrumb">` with structured separator icons |
| `Skeleton` | `variant`: `text \| rect \| circle \| card`, `count` | Smooth pulse placeholder matching real card/table geometry |
| `Toast` | `type`: `success \| error \| warning \| info`, `title`, `description`, `duration` | Managed via `ToastProvider`, `aria-live="polite"` |
| `Alert` | `variant`: `info \| success \| warning \| error`, `title`, `dismissible` | Inline form & checkout notice banners |
| `EmptyState` | `icon`, `title`, `description`, `actionLabel`, `onAction` | Shown for empty cart, empty wishlist, zero search results, empty admin tables |
| `ConfirmDialog` | `isOpen`, `title`, `message`, `confirmLabel`, `variant`: `danger \| primary`, `isLoading` | Guards destructive admin deletes, order cancellations, and return approvals |
| `ImageUploader` | `files`, `onUpload`, `maxFiles`, `maxSizeMB`, `accept`, `onRemove`, `onReorder` | Client-side MIME/size validation + drag/reorder preview tiles |

---

## 2. Shared Commerce Components (`src/components/common/`)

| Component | Purpose |
|---|---|
| `PriceDisplay` | Formats INR (`₹`) via `Intl.NumberFormat('en-IN')`, renders strike-through MRP + calculated discount percentage badge |
| `ProductCard` | Consistent image ratio (`4:5`), hover secondary image/zoom, discount/new badge, wishlist toggle button, rating summary, quick-add CTA |
| `ProductGrid` | Responsive grid (`2 cols` mobile, `3 cols` tablet, `4 cols` desktop) with built-in `Skeleton` loading and `EmptyState` fallback |
| `SearchBar` | Debounced search input with live suggestions popover (products + categories) and `Enter` navigation to `/search?q=...` |
| `RatingStars` | Renders 1–5 star rating fill + review count link |
| `QuantitySelector` | Decrement/increment stepper clamped cleanly between `1` and `availableStock` |
| `FilterChips` | Active filter pills (`Category`, `Brand`, `Price`, `Rating`, `In Stock`) with individual remove & "Clear all" triggers |

---

## 3. Layout Components (`src/layouts/` & `src/components/layout/`)

### A. `CustomerLayout`
- **AnnouncementBar**: Dismissible top strip for shipping thresholds & seasonal offers.
- **StoreHeader**:
  - Desktop: Brand logo, primary category navigation dropdowns, centered/expandable `SearchBar`, Account menu (`Login/Register` or `Profile/Orders`), Wishlist icon with count, Cart icon with live count badge.
  - Mobile: Hamburger drawer trigger, logo, Search trigger, Cart badge.
- **StoreFooter**: Brand summary, Shop categories, Customer service links, Newsletter subscription form (React Hook Form + Zod), payment trust badges, copyright & policy links.

### B. `AuthLayout`
- Clean split or centered elevated card layout with brand mark, back-to-store link, and distraction-free auth forms.

### C. `AdminLayout`
- **AdminSidebar**: Collapsible left rail (`260px` expanded / `76px` collapsed on desktop; slide-over `Drawer` on mobile/tablet) grouped logically:
  - *Overview*: Dashboard, Reports & Analytics
  - *Catalog*: Products, Categories, Brands, Variants, Banners
  - *Supply*: Inventory, Stock Movements
  - *Sales*: Orders, Payments, Shipments, Returns & Refunds, Coupons
  - *Engagement & Access*: Customers, Reviews, Staff Management, Settings
- **AdminTopbar**: Sidebar toggle, dynamic `Breadcrumb`, global admin search (`Orders / Products / Customers`), notification bell popover (low-stock & new order alerts), and admin profile dropdown with quick switch back to storefront or logout.

---

## 4. Feature Component Matrix (`src/features/`)

- **`auth`**: `LoginForm`, `RegisterForm`, `ForgotPasswordForm`, `ResetPasswordForm`, `VerifyEmailCard`
- **`home`**: `HeroBanner`, `FeaturedCategories`, `ProductCarouselSection` (Trending / Best Sellers / New Arrivals), `PromoBannerGrid`, `SpecialOffersSection`, `TestimonialsSection`, `NewsletterBanner`
- **`products`**: `FilterSidebar`, `MobileFilterDrawer`, `SortDropdown`, `ProductImageGallery` (main zoomable stage + thumbnail strip), `VariantSelector` (size/color swatches with out-of-stock states), `ProductSpecsTable`, `RecentlyViewedStrip`
- **`reviews`**: `ReviewSummaryCard`, `ReviewList`, `WriteReviewModal` (verified-purchase check)
- **`cart`**: `CartItemRow`, `CouponBox`, `CartSummaryCard`
- **`wishlist`**: `WishlistGrid`, `WishlistCard` (Move to Cart / Remove actions)
- **`checkout`**: `CheckoutStepper`, `AddressStep`, `ShippingMethodStep`, `PaymentMethodStep` (Razorpay / COD option placeholder), `OrderReviewStep`, `OrderSummarySidebar`
- **`orders`**: `OrderCard`, `OrderStatusTimeline`, `ShipmentTracker`, `CancelOrderModal`, `ReturnRequestModal`
- **`profile`**: `ProfileSidebar`, `ProfileDetailsForm`, `AddressBookGrid`, `AddressFormModal`, `ChangePasswordForm`
- **`admin`**:
  - `KpiMetricCard`, `RevenueTrendChart` (Recharts AreaChart), `OrderStatusChart` (Recharts PieChart/BarChart), `TopProductsWidget`, `LowStockAlertList`
  - `ProductForm` (multi-tab or sectioned: General, Pricing/SKU, Variants Matrix, Media via `ImageUploader`, SEO), `StockAdjustmentModal`
  - `OrderFulfillmentPanel`, `StatusTransitionControl`, `RefundActionModal`
  - `CouponFormModal`, `BannerFormModal`, `StaffRoleModal`, `StoreSettingsForm`
