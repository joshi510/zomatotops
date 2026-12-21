import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  value: number;
  max: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}

export function QuantitySelector({ value, max, onChange, disabled }: QuantitySelectorProps) {
  return (
    <div className="inline-flex items-center rounded-md border border-border-strong bg-surface">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-subtle disabled:opacity-40"
        aria-label="Decrease quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[34px] text-center font-mono text-sm font-medium text-ink">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-subtle disabled:opacity-40"
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
