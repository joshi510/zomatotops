import { Star } from 'lucide-react';
import { cn } from '@/utils/cn';

interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
}

export function RatingStars({ rating, count, size = 'sm' }: RatingStarsProps) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const filledCount = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5 text-amber-500" aria-label={`Rated ${rating} out of 5`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={cn(iconSize, i < filledCount ? 'fill-current' : 'text-border-strong')}
            aria-hidden="true"
          />
        ))}
      </div>
      <span className="text-xs font-medium text-ink-secondary">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-xs text-ink-muted">({count})</span>}
    </div>
  );
}
