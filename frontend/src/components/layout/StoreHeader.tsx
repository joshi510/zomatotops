import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '@/services/categories.api';
import { queryKeys } from '@/lib/query-client';
import { useAuthStore } from '@/store/auth.store';
import { useCartStore } from '@/store/cart.store';
import { useWishlistStore } from '@/store/wishlist.store';
import { Drawer, Dropdown, type DropdownItem } from '@/components/ui';
import { SearchBar } from '@/components/common/SearchBar';
import { cn } from '@/utils/cn';

export function StoreHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const navigate = useNavigate();

  const { user, isAuthenticated, clearSession } = useAuthStore();
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const wishlistCount = useWishlistStore((s) => s.productIds.length);

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories(),
    queryFn: categoriesApi.list,
  });

  const accountMenuItems: DropdownItem[] = isAuthenticated
    ? [
        ...(user?.role === 'ADMIN' || user?.role === 'STAFF'
          ? [
              {
                label: 'Admin Dashboard',
                icon: <LayoutDashboard className="h-4 w-4" />,
                onClick: () => navigate('/admin'),
              },
            ]
          : []),
        {
          label: 'My Profile',
          icon: <UserIcon className="h-4 w-4" />,
          onClick: () => navigate('/profile'),
        },
        {
          label: 'My Orders',
          icon: <Package className="h-4 w-4" />,
          onClick: () => navigate('/orders'),
        },
        {
          label: 'Sign Out',
          icon: <LogOut className="h-4 w-4" />,
          danger: true,
          onClick: () => {
            clearSession();
            navigate('/');
          },
        },
      ]
    : [
        { label: 'Sign In', onClick: () => navigate('/login') },
        { label: 'Create Account', onClick: () => navigate('/register') },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Mobile Menu Trigger + Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-md p-2 text-ink hover:bg-subtle lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary font-display text-sm font-bold text-white">
              A
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
              Aurelia<span className="font-normal text-accent-hover">Maison</span>
            </span>
          </Link>
        </div>

        {/* Desktop Category Nav */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Store categories">
          <NavLink
            to="/products"
            className={({ isActive }) =>
              cn(
                'text-sm font-medium transition-colors hover:text-accent-hover',
                isActive ? 'text-accent-hover' : 'text-ink-secondary'
              )
            }
          >
            Shop All
          </NavLink>
          {categories.slice(0, 4).map((cat) => (
            <NavLink
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors hover:text-accent-hover',
                  isActive ? 'text-accent-hover' : 'text-ink-secondary'
                )
              }
            >
              {cat.name}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Search Bar */}
        <div className="hidden max-w-xs flex-1 md:block">
          <SearchBar />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="rounded-full p-2 text-ink-secondary hover:bg-subtle hover:text-ink md:hidden"
            aria-label="Toggle search"
          >
            <Search className="h-5 w-5" />
          </button>

          <Dropdown
            align="right"
            items={accountMenuItems}
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full p-2 text-ink-secondary hover:bg-subtle hover:text-ink"
                aria-label="Account menu"
              >
                <UserIcon className="h-5 w-5" />
                {isAuthenticated && user && (
                  <span className="hidden max-w-[90px] truncate text-xs font-medium text-ink xl:inline">
                    {user.fullName.split(' ')[0]}
                  </span>
                )}
              </button>
            }
          />

          <Link
            to="/wishlist"
            className="relative rounded-full p-2 text-ink-secondary hover:bg-subtle hover:text-ink"
            aria-label={`Wishlist (${wishlistCount} items)`}
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            className="relative rounded-full p-2 text-ink-secondary hover:bg-subtle hover:text-ink"
            aria-label={`Shopping cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Search Collapse */}
      {mobileSearchOpen && (
        <div className="border-t border-border bg-surface px-4 py-3 md:hidden">
          <SearchBar onNavigate={() => setMobileSearchOpen(false)} />
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      <Drawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        title="Browse Aurelia Maison"
      >
        <nav className="flex flex-col divide-y divide-border" aria-label="Mobile menu">
          <Link
            to="/products"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3.5 text-sm font-semibold text-ink hover:text-accent-hover"
          >
            Shop All Products
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 text-sm font-medium text-ink-secondary hover:text-ink"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            to="/orders"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3.5 text-sm font-medium text-ink-secondary hover:text-ink"
          >
            Track Orders
          </Link>
          {(user?.role === 'ADMIN' || user?.role === 'STAFF') && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 text-sm font-semibold text-accent-hover"
            >
              Open Admin Console
            </Link>
          )}
        </nav>
      </Drawer>
    </header>
  );
}
