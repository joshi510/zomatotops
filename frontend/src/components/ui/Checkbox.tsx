import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, error, id, ...props }, ref) => {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1">
        <label
          htmlFor={checkboxId}
          className={cn('inline-flex cursor-pointer items-start gap-2.5 text-sm text-ink', className)}
        >
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-border-strong text-accent focus:ring-accent"
            {...props}
          />
          <span>
            <span className="font-medium">{label}</span>
            {description && <span className="block text-xs text-ink-muted">{description}</span>}
          </span>
        </label>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';
