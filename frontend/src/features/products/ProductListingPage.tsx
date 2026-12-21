import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { productsApi, type ProductListParams } from '@/services/products.api';
import { categoriesApi } from '@/services/categories.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Breadcrumb,
  Button,
  Checkbox,
  Drawer,
  Pagination,
  Select,
} from '@/components/ui';
import { ProductGrid } from '@/components/common/ProductGrid';
import { FilterChips, type FilterChipItem } from '@/components/common/FilterChips';

const SORT_OPTIONS = [
  { label: 'Sort: Featured', value: 'featured' },
  { label: 'Price: Low to High', value: 'price-asc' },
  { label: 'Price: High to Low', value: 'price-desc' },
  { label: 'Newest Arrivals', value: 'newest' },
  { label: 'Top Rated', value: 'rating' },
  { label: 'Biggest Discount', value: 'discount' },
];

const PRICE_RANGES = [
  { label: 'All Prices', value: '' },
  { label: 'Under ₹5,000', value: '0-5000' },
  { label: '₹5,000 – ₹15,000', value: '5000-15000' },
  { label: '₹15,000 – ₹35,000', value: '15000-35000' },
];

export default function ProductListingPage() {
  const { slug: categoryParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const q = searchParams.get('q') ?? '';
  const category = categoryParam ?? searchParams.get('category') ?? '';
  const brand = searchParams.get('brand') ?? '';
  const priceRange = searchParams.get('price') ?? '';
  const minRating = searchParams.get('rating') ? Number(searchParams.get('rating')) : undefined;
  const inStockOnly = searchParams.get('inStock') === 'true';
  const sort = (searchParams.get('sort') as ProductListParams['sort']) ?? 'featured';
  const page = Number(searchParams.get('page') ?? '1');

  const [minPrice, maxPrice] = useMemo(() => {
    if (!priceRange) return [undefined, undefined];
    const [min, max] = priceRange.split('-').map(Number);
    return [min, max];
  }, [priceRange]);

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories(),
    queryFn: categoriesApi.list,
  });

  const { data: brands = [] } = useQuery({
    queryKey: queryKeys.brands(),
    queryFn: categoriesApi.listBrands,
  });

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const pageTitle = q
    ? `Search results for “${q}”`
    : activeCategoryObj
      ? activeCategoryObj.name
      : 'All Products';

  usePageMeta(pageTitle, 'Browse curated products with category, brand, price, and rating filters.');

  const queryParams: ProductListParams = {
    q: q || undefined,
    category: category || undefined,
    brand: brand || undefined,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly: inStockOnly || undefined,
    sort,
    page,
    pageSize: 9,
  };

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.products(queryParams),
    queryFn: () => productsApi.list(queryParams),
  });

  const updateParam = (key: string, value?: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const chips: FilterChipItem[] = [];
  if (q) chips.push({ key: 'q', label: `Search: "${q}"`, onRemove: () => updateParam('q') });
  if (category && !categoryParam) {
    chips.push({
      key: 'category',
      label: `Category: ${activeCategoryObj?.name ?? category}`,
      onRemove: () => updateParam('category'),
    });
  }
  if (brand) {
    const brandName = brands.find((b) => b.id === brand)?.name ?? brand;
    chips.push({ key: 'brand', label: `Brand: ${brandName}`, onRemove: () => updateParam('brand') });
  }
  if (priceRange) {
    chips.push({ key: 'price', label: `Price: ₹${priceRange.replace('-', ' – ₹')}`, onRemove: () => updateParam('price') });
  }
  if (minRating) {
    chips.push({ key: 'rating', label: `${minRating}★ & above`, onRemove: () => updateParam('rating') });
  }
  if (inStockOnly) {
    chips.push({ key: 'inStock', label: 'In stock only', onRemove: () => updateParam('inStock') });
  }

  const filterPanelContent = (
    <div className="space-y-6">
      {!categoryParam && (
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Category
          </h3>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => updateParam('category')}
              className={`block w-full rounded-md px-2.5 py-1.5 text-left text-sm ${
                !category ? 'bg-primary font-medium text-white' : 'text-ink-secondary hover:bg-subtle'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm ${
                  category === cat.slug
                    ? 'bg-primary font-medium text-white'
                    : 'text-ink-secondary hover:bg-subtle'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-xs opacity-70">{cat.productCount}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Brand
        </h3>
        <Select
          value={brand}
          onChange={(e) => updateParam('brand', e.target.value)}
          options={brands.map((b) => ({ label: b.name, value: b.id }))}
          placeholder="All Brands"
        />
      </div>

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Price Range
        </h3>
        <Select
          value={priceRange}
          onChange={(e) => updateParam('price', e.target.value)}
          options={PRICE_RANGES}
        />
      </div>

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Minimum Rating
        </h3>
        <Select
          value={minRating ? String(minRating) : ''}
          onChange={(e) => updateParam('rating', e.target.value)}
          options={[
            { label: 'Any Rating', value: '' },
            { label: '4.5★ & above', value: '4.5' },
            { label: '4.0★ & above', value: '4.0' },
          ]}
        />
      </div>

      <div className="border-t border-border pt-4">
        <Checkbox
          label="In stock only"
          checked={inStockOnly}
          onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
        />
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          ...(categoryParam
            ? [{ label: 'Products', to: '/products' }, { label: pageTitle }]
            : [{ label: pageTitle }]),
        ]}
      />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{pageTitle}</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {data ? `${data.total} curated items available` : 'Loading catalog...'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden"
          >
            Filters
          </Button>
          <Select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            options={SORT_OPTIONS}
            className="w-48"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block" aria-label="Catalog filters">
          <div className="sticky top-24 rounded-xl border border-border bg-surface p-5 shadow-card">
            {filterPanelContent}
          </div>
        </aside>

        {/* Main Grid */}
        <div className="space-y-6 lg:col-span-3">
          <FilterChips chips={chips} onClearAll={clearAllFilters} />

          <ProductGrid
            columns={3}
            products={data?.items ?? []}
            isLoading={isLoading}
            onReset={clearAllFilters}
          />

          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalItems={data.total}
              onPageChange={(nextPage) => updateParam('page', String(nextPage))}
            />
          )}
        </div>
      </div>

      <Drawer
        isOpen={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        side="left"
        title="Filter Products"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={clearAllFilters}>
              Reset
            </Button>
            <Button fullWidth onClick={() => setMobileFilterOpen(false)}>
              Apply
            </Button>
          </div>
        }
      >
        {filterPanelContent}
      </Drawer>
    </div>
  );
}
