import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem {
  key: string;
  label: string;
  badge?: string | number;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  variant?: 'underline' | 'pill';
}

export function Tabs({ items, activeKey, onChange, variant = 'underline' }: TabsProps) {
  const activeTab = items.find((item) => item.key === activeKey) ?? items[0];

  return (
    <div>
      <div
        role="tablist"
        className={cn(
          'flex flex-wrap gap-2',
          variant === 'underline' && 'border-b border-border gap-6'
        )}
      >
        {items.map((item) => {
          const isActive = item.key === activeTab?.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.key)}
              className={cn(
                'inline-flex items-center gap-2 text-sm font-medium transition-colors',
                variant === 'underline'
                  ? cn(
                      'border-b-2 pb-3',
                      isActive
                        ? 'border-accent text-ink'
                        : 'border-transparent text-ink-secondary hover:text-ink'
                    )
                  : cn(
                      'rounded-md px-3.5 py-2',
                      isActive
                        ? 'bg-primary text-white'
                        : 'bg-subtle text-ink-secondary hover:text-ink'
                    )
              )}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs',
                    isActive && variant === 'pill'
                      ? 'bg-white/20 text-white'
                      : 'bg-subtle text-ink-secondary'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="pt-5">
        {activeTab?.content}
      </div>
    </div>
  );
}
