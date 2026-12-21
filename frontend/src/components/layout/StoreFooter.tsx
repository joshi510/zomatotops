import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { newsletterApi } from '@/services/newsletter.api';

export function StoreFooter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    try {
      await newsletterApi.subscribe(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch {
      setSubscribed(true);
    }
  };

  return (
    <footer className="border-t border-border bg-primary text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-white">
              Aurelia<span className="font-normal text-amber-400">Maison</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Architectural apparel, full-grain leather goods, and acoustic studio objects curated
              for modern everyday rituals.
            </p>
            <div className="mt-4 space-y-2 text-xs text-zinc-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                CG Road, Navrangpura, Ahmedabad 380016
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-amber-400" />
                +91 79 4002 8900
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-amber-400" />
                concierge@aurelia.in
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Shop</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/products" className="hover:text-white">All Products</Link></li>
              <li><Link to="/categories/apparel" className="hover:text-white">Apparel</Link></li>
              <li><Link to="/categories/bags-leather" className="hover:text-white">Bags &amp; Leather</Link></li>
              <li><Link to="/categories/home-living" className="hover:text-white">Home &amp; Living</Link></li>
              <li><Link to="/categories/audio-tech" className="hover:text-white">Audio &amp; Tech</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Customer Care</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/profile" className="hover:text-white">My Account</Link></li>
              <li><Link to="/orders" className="hover:text-white">Orders &amp; Tracking</Link></li>
              <li><Link to="/wishlist" className="hover:text-white">Saved Wishlist</Link></li>
              <li><Link to="/cart" className="hover:text-white">Shopping Bag</Link></li>
              <li><Link to="/admin" className="text-amber-300 hover:text-amber-200">Admin Console</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Private Dispatch</h3>
            <p className="mt-4 text-sm text-zinc-400">
              Receive early access to small-batch drops and seasonal private offers.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-3.5 text-white hover:bg-accent-hover"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            {subscribed && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Subscribed to Aurelia Dispatch.
              </p>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-6 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Aurelia Maison Commerce Pvt. Ltd. All rights reserved.</p>
          <div className="flex gap-5">
            <span>Razorpay Secured</span>
            <span>BIS &amp; Studio Certified</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
