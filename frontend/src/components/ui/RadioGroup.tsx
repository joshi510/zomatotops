import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  meta?: ReactNode;
}

interface RadioGroupProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  orientation?: 'vertical' | 'horizontal';
}

export function RadioGroup({
  name,
  value,
  onChange,
  options,
  orientation = 'vertical',
}: RadioGroupProps) {
  return (
    <div
      role="radiogroup"
      className={cn(
        'flex gap-3',
        orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap'
      )}
    >
      {options.map((opt) => {
        const checked = value === opt.value;
        return (
          <label
            key={opt.value}
            className={cn(
              'flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors',
              checked
                ? 'border-accent bg-accent-soft/40'
                : 'border-border bg-surface hover:border-border-strong'
            )}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
                className="mt-1 h-4 w-4 border-border-strong text-accent focus:ring-accent"
              />
              <div>
                <div className="text-sm font-medium text-ink">{opt.label}</div>
                {opt.description && (
                  <p className="mt-0.5 text-xs text-ink-secondary">{opt.description}</p>
                )}
              </div>
            </div>
            {opt.meta && <div className="text-sm font-semibold text-ink">{opt.meta}</div>}
          </label>
        );
      })}
    </div>
  );
}
