# Frontend Architecture Specification

## 1. Repository Inspection & Assumptions

### Existing Workspace State
Inspection of `c:\Users\Admin\Desktop\AI-Generalist` shows only `masterprompt.txt` (Full-Stack Phase 0 prompt). No `docs/`, `frontend/`, or `backend/` implementation directories exist yet.

### Documented Architectural Assumptions
Because no backend codebase or approved `API_SPECIFICATION.md` exists in the repository yet:
1. **Frontend Workspace Location**: The React + TypeScript application will reside inside `frontend/` at the repository root (`c:\Users\Admin\Desktop\AI-Generalist\frontend/`), keeping `docs/` cleanly separated at `c:\Users\Admin\Desktop\AI-Generalist\docs/`.
2. **Backend Contract Alignment**: All API routes assume a RESTful FastAPI backend prefixed at `/api/v1` (`VITE_API_BASE_URL`), using UUID string IDs, ISO-8601 UTC timestamps, and decimal strings or explicit INR (`₹`) currency fields for monetary values.
3. **Mock Mode Isolation**: Until FastAPI endpoints are deployed, all API services will run behind a strict environment toggle (`VITE_USE_MOCK_API=true`). When `false`, every request flows strictly through Axios to `VITE_API_BASE_URL` with zero silent mock fallback.

---

## 2. Technology Stack

| Layer | Technology | Purpose & Rationale |
|---|---|---|
| Core | React 18.3 + TypeScript 5.x | Mature type safety and broad compatibility with Recharts & Framer Motion |
| Build Tool | Vite 6.x | Fast HMR, route-level code splitting, strict `VITE_` env handling |
| Styling | Tailwind CSS 3.4 + CSS Design Tokens | Utility-first layout speed backed by semantic CSS custom properties |
| Routing | React Router DOM 7.x | Declarative nested layouts, lazy routes, and RBAC route guards |
| Server State | TanStack Query 5.x | Caching, background refetch, pagination, optimistic mutations |
| HTTP Client | Axios | Centralized base URL, JWT auth injection, single-flight refresh interceptor |
| Client State | Zustand 5.x | Lightweight persistent stores for auth session, cart, wishlist, UI state |
| Forms & Validation | React Hook Form + Zod | Zero-boilerplate schema validation and accessible field errors |
| Icons | Lucide React | Consistent crisp stroke iconography across storefront and admin |
| Charts | Recharts | Composable responsive analytics charts for Admin Dashboard |
| Motion | Framer Motion | Purposeful drawer, modal, and page transitions (respecting reduced motion) |
| Testing | Vitest + React Testing Library + Playwright | Unit, integration, form validation, and E2E verification |

---

## 3. Feature-Based Folder Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Root shell mounting Providers + AppRouter
│   │   ├── providers/
│   │   │   ├── QueryProvider.tsx   # TanStack QueryClientProvider + Devtools
│   │   │   ├── ToastProvider.tsx   # Global notification viewport
│   │   │   └── ErrorBoundary.tsx   # Top-level + route-level error recovery
│   │   └── router/
│   │       ├── AppRouter.tsx       # Lazy-loaded route tree
│   │       ├── ProtectedRoute.tsx  # Authenticated customer/user guard
│   │       ├── RoleGuard.tsx       # ADMIN / STAFF role & permission guard
│   │       └── PublicOnlyRoute.tsx # Redirects signed-in users away from auth pages
│   ├── assets/                     # Brand marks, hero banners, fallback SVG illustrations
│   ├── components/
│   │   ├── ui/                     # Pure primitives (Button, Input, Modal, DataTable, etc.)
│   │   ├── common/                 # Reusable commerce widgets (ProductCard, PriceDisplay, SearchBar)
│   │   └── layout/                 # Header, Footer, AnnouncementBar, AdminSidebar, AdminTopbar
│   ├── layouts/
│   │   ├── CustomerLayout.tsx
│   │   ├── AuthLayout.tsx
│   │   └── AdminLayout.tsx
│   ├── features/
│   │   ├── auth/                   # components/, hooks/, api/, schemas/, types/
│   │   ├── home/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── profile/
│   │   ├── reviews/
│   │   └── admin/
│   │       ├── dashboard/
│   │       ├── products/
│   │       ├── categories/
│   │       ├── brands/
│   │       ├── inventory/
│   │       ├── orders/
│   │       ├── customers/
│   │       ├── coupons/
│   │       ├── reviews/
│   │       ├── payments/
│   │       ├── shipments/
│   │       ├── returns/
│   │       ├── banners/
│   │       ├── analytics/
│   │       ├── staff/
│   │       └── settings/
│   ├── hooks/                      # Shared hooks (useDebounce, useMediaQuery, usePageMeta)
│   ├── lib/
│   │   ├── axios.ts                # Axios instance + JWT refresh interceptor
│   │   ├── query-client.ts         # Global TanStack Query config & queryKeys factory
│   │   └── env.ts                  # Typed runtime env parser (VITE_API_BASE_URL, VITE_USE_MOCK_API)
│   ├── services/                   # Centralized API service modules + mock adapters
│   ├── store/                      # Zustand stores (auth.store.ts, cart.store.ts, wishlist.store.ts, ui.store.ts)
│   ├── types/                      # Global TypeScript contracts (api.ts, entities.ts, enums.ts)
│   ├── utils/                      # Currency formatter (INR), date formatter, cn() class helper
│   ├── styles/
│   │   ├── tokens.css              # Color, spacing, typography, shadow, radius CSS variables
│   │   └── index.css               # Tailwind directives + base resets
│   └── main.tsx
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── index.html
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

### Feature Encapsulation Rules
- UI components never call `axios` directly; they consume feature hooks (`useProductsQuery`, `useAddToCartMutation`) that wrap `services/*.api.ts`.
- Shared primitives in `src/components/ui/` must remain domain-agnostic (zero imports from `features/` or `store/`).

---

## 4. Design System Specification

### Color Tokens (`tokens.css` & `tailwind.config.ts`)
- **Brand Primary (Obsidian Ink)**: `--color-primary: #111827` (High-contrast primary actions, headings)
- **Brand Accent (Champagne Amber)**: `--color-accent: #B47B2B` / hover `#96631E` (Luxury retail highlights, active states, editorial accents)
- **Surfaces**:
  - `--color-bg-canvas: #FAFAF9` (Warm alabaster page background)
  - `--color-bg-surface: #FFFFFF` (Cards, tables, modals)
  - `--color-bg-subtle: #F4F4F5` (Inputs, table headers, hover fills)
  - `--color-admin-sidebar: #0F172A` (Crisp dark slate admin rail)
- **Text Hierarchy**:
  - `--color-text-primary: #18181B`
  - `--color-text-secondary: #52525B`
  - `--color-text-muted: #71717A`
- **Borders**: `--color-border: #E4E4E7`, `--color-border-strong: #D4D4D8`
- **Semantic Status**:
  - Success: `#15803D` / bg `#F0FDF4`
  - Warning: `#B45309` / bg `#FFFBEB`
  - Danger: `#B91C1C` / bg `#FEF2F2`
  - Info: `#1D4ED8` / bg `#EFF6FF`

### Typography Scale
- **Display / Headings**: `'Plus Jakarta Sans', sans-serif` (or `'Cormorant Garamond'` optional editorial display accents on hero headlines)
- **Body / UI Controls**: `'Inter', system-ui, sans-serif`
- **Monospace (SKUs, Order IDs, Totals)**: `'JetBrains Mono', monospace`
- **Scale**:
  - `display`: `2.5rem` (40px) / line-height `1.12` / `-0.02em`
  - `h1`: `2rem` (32px) / `1.2`
  - `h2`: `1.5rem` (24px) / `1.25`
  - `h3`: `1.125rem` (18px) / `1.35`
  - `body`: `0.9375rem` (15px) / `1.6`
  - `sm`: `0.8125rem` (13px) / `1.5`
  - `xs`: `0.75rem` (12px) / `1.4`

### Spacing, Radius, Shadows & Motion
- **Spacing**: 4px base unit (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px`).
- **Border Radius**: `sm: 6px` (inputs/badges), `md: 10px` (buttons/cards), `lg: 14px` (modals/panels), `full: 9999px` (pills/avatars).
- **Shadows**:
  - `shadow-xs`: `0 1px 2px rgba(15, 23, 42, 0.04)`
  - `shadow-card`: `0 6px 20px -4px rgba(15, 23, 42, 0.06)`
  - `shadow-modal`: `0 24px 48px -12px rgba(15, 23, 42, 0.16)`
- **Motion**: Framer Motion transitions capped at `180ms–240ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) for drawers, dropdowns, and dialogs; honors `prefers-reduced-motion`.

---

## 5. State Management Strategy

| Concern | Owner | Persistence | Sync Strategy |
|---|---|---|---|
| Access token, user summary, role | `useAuthStore` (Zustand) | `sessionStorage` / memory + refresh flow | Cleared on logout or 401 refresh failure |
| Guest cart / quick UI cart badge | `useCartStore` (Zustand) | `localStorage` (guest only) | Merged with backend `/cart` on login; server becomes source of truth via TanStack Query |
| Wishlist item IDs (optimistic UI) | `useWishlistStore` (Zustand) | `localStorage` (guest only) | Synced via `/wishlist` queries when authenticated |
| Drawers, modals, sidebar state, toasts, recently viewed | `useUIStore` (Zustand) | `localStorage` (preferences + recently viewed) | Purely client-side |
| Catalog, PDP, Cart totals, Orders, Reviews, Admin tables & KPIs | TanStack Query | In-memory query cache (`staleTime: 60s`) | Keyed via `queryKeys`, invalidated on mutations |

**Rule**: Server lists (products, orders, customers, inventory) are **never** duplicated into Zustand.

---

## 6. Execution Roadmap (Phases 0–11)

- **Phase 0**: Architecture & Design System docs (Current Phase — awaiting approval).
- **Phase 1**: Vite + TypeScript + Tailwind + ESLint/Prettier + `lib/axios.ts` + `lib/query-client.ts` + `store/` setup.
- **Phase 2**: Reusable `components/ui/` library + Storybook-style showcase or unit test verification.
- **Phase 3**: `CustomerLayout` + Announcement Bar + Header + Search + Footer + Homepage.
- **Phase 4**: Product Listing Page (filters, mobile drawer, sorting, pagination) + Product Details Page (gallery, variants, reviews, recently viewed).
- **Phase 5**: Authentication pages (Login, Register, Forgot/Reset Password, Email Verification) + Customer Profile & Address Book.
- **Phase 6**: Cart Page + Coupon application + Wishlist Page.
- **Phase 7**: Multi-step Checkout (Address, Shipping, Payment/Razorpay adapter, Review) + Order Confirmation, History, Details, Tracking, Cancel/Return.
- **Phase 8**: `AdminLayout` (collapsible sidebar, topbar, RBAC guards) + Dashboard Analytics (Recharts).
- **Phase 9**: Admin CRUD & Operations modules (Products, Add/Edit, Variants, Categories, Brands, Inventory, Stock Movements, Orders, Customers, Coupons, Reviews, Payments, Shipments, Returns, Banners, Analytics, Staff, Settings).
- **Phase 10**: Real API integration verification, env switching audit, error boundary hardening.
- **Phase 11**: Vitest + React Testing Library + Playwright E2E suite, responsive QA, SEO & accessibility audit.
