import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Copy, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { categoriesApi } from '@/services/categories.api';
import { productsApi } from '@/services/products.api';
import { newsletterApi } from '@/services/newsletter.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useUIStore } from '@/store/ui.store';
import { ProductGrid } from '@/components/common/ProductGrid';
import { Button, Card, Skeleton } from '@/components/ui';
import { FALLBACK_PRODUCT_IMAGE } from '@/services/mock-db';

const TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'The Solis Merino Overshirt arrived in zero-plastic garment packaging with tailoring that easily rivals European houses twice its price.',
    author: 'Rohan Mehta',
    city: 'Mumbai',
    item: 'Solis Merino Wool Overshirt',
  },
  {
    id: 't2',
    quote:
      'Fast BlueDart delivery to Ahmedabad and genuinely neutral acoustic tuning on the Vesper Studio headphones.',
    author: 'Dhrumil Joshi',
    city: 'Ahmedabad',
    item: 'Vesper Studio ANC Headphones',
  },
  {
    id: 't3',
    quote:
      'Kanso stoneware and Nordic brass lamps completely elevated our studio workspace. Effortless checkout and live tracking.',
    author: 'Ananya Nair',
    city: 'Bengaluru',
    item: 'Nordic Alabaster Lamp',
  },
];

export default function HomePage() {
  usePageMeta(
    'Curated Modern Lifestyle & Objects',
    'Shop architectural apparel, full-grain leather bags, home objects, and studio audio from Aurelia Maison.'
  );

  const pushToast = useUIStore((s) => s.pushToast);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: categories = [], isLoading: catsLoading } = useQuery({
    queryKey: queryKeys.categories(),
    queryFn: categoriesApi.list,
  });

  const { data: banners = [] } = useQuery({
    queryKey: queryKeys.banners(),
    queryFn: categoriesApi.listBanners,
  });

  const { data: trendingData, isLoading: trendingLoading } = useQuery({
    queryKey: queryKeys.products({ tag: 'trending', pageSize: 4 }),
    queryFn: () => productsApi.list({ tag: 'trending', pageSize: 4 }),
  });

  const { data: bestSellerData, isLoading: bestLoading } = useQuery({
    queryKey: queryKeys.products({ tag: 'best-seller', pageSize: 4 }),
    queryFn: () => productsApi.list({ tag: 'best-seller', pageSize: 4 }),
  });

  const { data: newArrivalData, isLoading: newLoading } = useQuery({
    queryKey: queryKeys.products({ tag: 'new-arrival', pageSize: 4 }),
    queryFn: () => productsApi.list({ tag: 'new-arrival', pageSize: 4 }),
  });

  const heroBanner = banners.find((b) => b.placement === 'HERO');
  const promoBanner = banners.find((b) => b.placement === 'PROMO');

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(code);
    pushToast({ type: 'success', title: `Copied ${code}`, description: 'Apply at cart or checkout.' });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      setNewsletterError('Please enter a valid email address.');
      return;
    }
    setNewsletterError('');
    try {
      await newsletterApi.subscribe(newsletterEmail.trim());
      setNewsletterEmail('');
      pushToast({
        type: 'success',
        title: 'Welcome to Aurelia Dispatch',
        description: 'You will receive our seasonal lookbooks and private releases.',
      });
    } catch (err) {
      setNewsletterError(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-primary text-white">
        <img
          src={heroBanner?.imageUrl ?? FALLBACK_PRODUCT_IMAGE}
          alt="Aurelia Maison Seasonal Collection"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium uppercase tracking-widest text-amber-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" /> Winter Studio Edit
            </span>
            <h1 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
              {heroBanner?.title ?? 'Architectural Essentials for Everyday Living'}
            </h1>
            <p className="text-base text-zinc-200 sm:text-lg">
              {heroBanner?.subtitle ??
                'Thoughtfully crafted apparel, tactile homeware, and precision audio objects engineered to last.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={heroBanner?.ctaTo ?? '/products'}>
                <Button variant="accent" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {heroBanner?.ctaLabel ?? 'Shop the Collection'}
                </Button>
              </Link>
              <Link to="/products?sort=newest">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/40 text-white hover:bg-white hover:text-primary"
                >
                  Explore New Arrivals
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="sm" className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-hover">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Free Express Shipping</p>
              <p className="text-xs text-ink-secondary">Complimentary insured delivery above ₹7,500</p>
            </div>
          </Card>
          <Card padding="sm" className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-hover">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Razorpay Verified Checkout</p>
              <p className="text-xs text-ink-secondary">UPI, Cards, NetBanking &amp; 14-day returns</p>
            </div>
          </Card>
          <Card padding="sm" className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-hover">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Small-Batch Provenance</p>
              <p className="text-xs text-ink-secondary">Sourced directly from partner ateliers</p>
            </div>
          </Card>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Departments
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">Featured Categories</h2>
          </div>
          <Link to="/products" className="text-sm font-medium text-accent-hover hover:underline">
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {catsLoading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5] w-full" />)
            : categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/categories/${cat.slug}`}
                  className="group relative overflow-hidden rounded-xl border border-border bg-subtle"
                >
                  <div className="aspect-[4/5] overflow-hidden">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 text-white">
                    <h3 className="font-display text-base font-semibold">{cat.name}</h3>
                    <p className="text-xs text-zinc-200">{cat.productCount} products</p>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* Trending Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Most Viewed
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">Trending Now</h2>
          </div>
          <Link to="/products?sort=rating" className="text-sm font-medium text-accent-hover hover:underline">
            Explore trending →
          </Link>
        </div>
        <ProductGrid products={trendingData?.items ?? []} isLoading={trendingLoading} />
      </section>

      {/* Promotional Banner & Special Offers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-xl bg-primary p-8 text-white lg:col-span-2">
            <img
              src={promoBanner?.imageUrl ?? FALLBACK_PRODUCT_IMAGE}
              alt="Special winter offers"
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="relative z-10 max-w-lg space-y-3">
              <span className="inline-block rounded bg-amber-400/20 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
                Limited Seasonal Offer
              </span>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                {promoBanner?.title ?? 'Winter Studio Edition · Up to 20% Off'}
              </h2>
              <p className="text-sm text-zinc-200">
                {promoBanner?.subtitle ?? 'Save on curated merino knitwear, desk hardware, and lamps.'}
              </p>
              <Link to={promoBanner?.ctaTo ?? '/products?sort=discount'} className="inline-block pt-2">
                <Button variant="accent" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {promoBanner?.ctaLabel ?? 'Shop Offers'}
                </Button>
              </Link>
            </div>
          </div>

          <Card className="flex flex-col justify-between bg-accent-soft/50">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
                Special Offer Codes
              </p>
              <h3 className="mt-1 text-xl font-bold text-ink">Unlock Instant Savings</h3>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Copy an active voucher below and apply it inside your shopping bag.
              </p>
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { code: 'AURELIA10', desc: '10% off orders above ₹5,000' },
                { code: 'WELCOME500', desc: 'Flat ₹500 off orders above ₹2,500' },
              ].map((offer) => (
                <div
                  key={offer.code}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-ink">{offer.code}</p>
                    <p className="text-xs text-ink-muted">{offer.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(offer.code)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-subtle"
                  >
                    {copiedCode === offer.code ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Best Selling Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Customer Favourites
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">Best Sellers</h2>
          </div>
          <Link to="/products" className="text-sm font-medium text-accent-hover hover:underline">
            Shop all →
          </Link>
        </div>
        <ProductGrid products={bestSellerData?.items ?? []} isLoading={bestLoading} />
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Just Landed
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">New Arrivals</h2>
          </div>
          <Link to="/products?sort=newest" className="text-sm font-medium text-accent-hover hover:underline">
            See newest →
          </Link>
        </div>
        <ProductGrid products={newArrivalData?.items ?? []} isLoading={newLoading} />
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
            Verified Reviews
          </p>
          <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">Trusted Across India</h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <div>
                <div className="mb-3 flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-ink-secondary">“{item.quote}”</p>
              </div>
              <div className="mt-5 border-t border-border pt-3">
                <p className="text-sm font-semibold text-ink">{item.author}</p>
                <p className="text-xs text-ink-muted">
                  {item.city} · {item.item}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card padding="lg" className="bg-subtle/60 text-center">
          <div className="mx-auto max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              The Journal
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-ink sm:text-3xl">
              Join the Aurelia Private Circle
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Receive early invitations to limited capsule releases, restock alerts, and studio
              editions.
            </p>
            <form onSubmit={handleNewsletter} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="home-newsletter" className="sr-only">
                Email address
              </label>
              <input
                id="home-newsletter"
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="h-11 flex-1 rounded-md border border-border-strong bg-surface px-4 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <Button type="submit" size="lg">
                Subscribe
              </Button>
            </form>
            {newsletterError && <p className="mt-2 text-xs text-red-600">{newsletterError}</p>}
          </div>
        </Card>
      </section>
    </div>
  );
}
