import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FolderTree,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Ticket,
  Truck,
  UserCog,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { Breadcrumb, Drawer, Dropdown, type BreadcrumbItem } from '@/components/ui';
import { cn } from '@/utils/cn';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'Reports & Analytics', to: '/admin/analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Products', to: '/admin/products', icon: Package },
      { label: 'Categories', to: '/admin/categories', icon: FolderTree },
      { label: 'Brands', to: '/admin/brands', icon: Tag },
      { label: 'Product Variants', to: '/admin/variants', icon: Layers },
      { label: 'Banners', to: '/admin/banners', icon: ImageIcon },
    ],
  },
  {
    label: 'Supply',
    items: [
      { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
      { label: 'Stock Movements', to: '/admin/stock-movements', icon: History },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
      { label: 'Payments', to: '/admin/payments', icon: CreditCard },
      { label: 'Shipments', to: '/admin/shipments', icon: Truck },
      { label: 'Returns & Refunds', to: '/admin/returns', icon: RotateCcw },
      { label: 'Coupons', to: '/admin/coupons', icon: Ticket },
    ],
  },
  {
    label: 'Customers & Admin',
    items: [
      { label: 'Customers', to: '/admin/customers', icon: Users },
      { label: 'Reviews', to: '/admin/reviews', icon: MessageSquare },
      { label: 'Staff Management', to: '/admin/staff', icon: UserCog },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
];

function buildAdminBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split('/').filter(Boolean);
  const crumbs: BreadcrumbItem[] = [{ label: 'Admin', to: '/admin' }];
  if (parts.length > 1) {
    const label = parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({ label, to: parts.length > 2 ? `/admin/${parts[1]}` : undefined });
  }
  if (parts.length > 2) {
    crumbs.push({ label: parts[2] === 'create' ? 'Create' : 'Details' });
  }
  return crumbs;
}

export function AdminLayout() {
  const { adminSidebarCollapsed, toggleAdminSidebar } = useUIStore();
  const { user, clearSession } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const { data: overview } = useQuery({
    queryKey: queryKeys.adminAnalytics('30d'),
    queryFn: adminApi.getAnalyticsOverview,
  });

  const breadcrumbs = buildAdminBreadcrumbs(location.pathname);

  const renderSidebarNav = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between py-4">
      <div className="space-y-5 overflow-y-auto px-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-accent text-white'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                          collapsed && 'justify-center px-2'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-800 px-3 pt-3">
        <Link
          to="/"
          className={cn(
            'flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white',
            collapsed && 'justify-center px-2'
          )}
        >
          <Store className="h-4 w-4 shrink-0" />
          {!collapsed && <span>View Storefront</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-white transition-all duration-200 lg:flex',
          adminSidebarCollapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          {!adminSidebarCollapsed && (
            <Link to="/admin" className="font-display text-base font-bold tracking-tight text-white">
              Aurelia <span className="text-amber-400">Admin</span>
            </Link>
          )}
          <button
            type="button"
            onClick={toggleAdminSidebar}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label={adminSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {adminSidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-hidden">{renderSidebarNav(adminSidebarCollapsed)}</div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-2 text-ink hover:bg-subtle lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Breadcrumb items={breadcrumbs} />
          </div>

          <div className="flex items-center gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickSearch.trim()) {
                  navigate(`/admin/products?q=${encodeURIComponent(quickSearch.trim())}`);
                }
              }}
              className="relative hidden sm:block"
            >
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search SKU or product..."
                className="h-9 w-56 rounded-md border border-border bg-subtle/60 pl-9 pr-3 text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative rounded-full p-2 text-ink-secondary hover:bg-subtle hover:text-ink"
                aria-label="Admin notifications"
              >
                <Bell className="h-5 w-5" />
                {(overview?.lowStockCount ?? 0) > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-40 mt-2 w-72 rounded-lg border border-border bg-surface p-3 shadow-popover">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Operational Alerts
                  </p>
                  <div className="mt-2 space-y-2 text-xs">
                    {overview?.lowStockAlerts.slice(0, 3).map((alert) => (
                      <Link
                        key={alert.sku}
                        to="/admin/inventory"
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-md bg-amber-50 p-2 text-amber-900 hover:bg-amber-100"
                      >
                        <span className="font-semibold">{alert.productName}</span> ({alert.variantName}) has only{' '}
                        <strong>{alert.stock}</strong> units left.
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <Dropdown
              align="right"
              items={[
                {
                  label: 'Visit Storefront',
                  icon: <Store className="h-4 w-4" />,
                  onClick: () => navigate('/'),
                },
                {
                  label: 'Sign Out',
                  icon: <LogOut className="h-4 w-4" />,
                  danger: true,
                  onClick: () => {
                    clearSession();
                    navigate('/login');
                  },
                },
              ]}
              trigger={
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-subtle/50 px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">
                    {user?.fullName?.[0] ?? 'A'}
                  </span>
                  <span className="hidden md:inline">{user?.fullName}</span>
                </button>
              }
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      <Drawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="left"
        title="Aurelia Admin"
      >
        <div className="-mx-5 -my-4 bg-slate-900 text-white">
          {renderSidebarNav(false, () => setMobileOpen(false))}
        </div>
      </Drawer>
    </div>
  );
}
