import { computeDiscountPercent, formatINR } from '@/utils/format';
import { cn } from '@/utils/cn';

interface PriceDisplayProps {
  price: number;
  compareAtPrice?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PriceDisplay({
  price,
  compareAtPrice,
  size = 'md',
  className,
}: PriceDisplayProps) {
  const discount = computeDiscountPercent(price, compareAtPrice);

  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span
        className={cn(
          'font-mono font-semibold text-ink',
          size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-base'
        )}
      >
        {formatINR(price)}
      </span>
      {compareAtPrice && compareAtPrice > price && (
        <span className="font-mono text-xs text-ink-muted line-through">
          {formatINR(compareAtPrice)}
        </span>
      )}
      {discount > 0 && (
        <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-hover">
          -{discount}%
        </span>
      )}
    </div>
  );
}
