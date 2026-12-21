import { useState, type FormEvent } from 'react';
import { ENV } from '@/lib/env';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, Card, Input } from '@/components/ui';

export default function AdminSettingsPage() {
  usePageMeta('Admin Settings');
  const pushToast = useUIStore((s) => s.pushToast);

  const [storeName, setStoreName] = useState('Aurelia Maison');
  const [supportEmail, setSupportEmail] = useState('concierge@aurelia.in');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState('7500');

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    pushToast({ type: 'success', title: 'Store settings saved' });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Store &amp; API Settings</h1>
        <p className="text-sm text-ink-secondary">Configure storefront defaults and review environment connectivity.</p>
      </div>

      <Card>
        <h2 className="text-base font-semibold text-ink">API Environment Status</h2>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-ink-secondary">Integration Mode</span>
            <Badge variant={ENV.USE_MOCK_API ? 'warning' : 'success'}>
              {ENV.USE_MOCK_API ? 'Mock Services Active' : 'Live FastAPI Connected'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-secondary">API Base URL</span>
            <span className="font-mono text-xs text-ink">{ENV.API_BASE_URL}</span>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-ink">Storefront Configuration</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Store Name" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          <Input label="Support Email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
          <Input
            label="Free Shipping Threshold (₹)"
            type="number"
            value={freeShippingThreshold}
            onChange={(e) => setFreeShippingThreshold(e.target.value)}
          />
          <Button type="submit">Save Settings</Button>
        </form>
      </Card>
    </div>
  );
}
