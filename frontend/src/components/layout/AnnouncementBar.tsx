import { Sparkles, X } from 'lucide-react';
import { useUIStore } from '@/store/ui.store';

export function AnnouncementBar() {
  const { announcementDismissed, dismissAnnouncement } = useUIStore();
  if (announcementDismissed) return null;

  return (
    <div className="relative bg-primary px-10 py-2 text-center text-xs font-medium tracking-wide text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
        <span>
          Complimentary insured shipping above ₹7,500 · Use code{' '}
          <span className="font-mono font-semibold text-amber-300">AURELIA10</span> for 10% off
        </span>
      </div>
      <button
        type="button"
        onClick={dismissAnnouncement}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-white/70 hover:text-white"
        aria-label="Dismiss announcement"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
