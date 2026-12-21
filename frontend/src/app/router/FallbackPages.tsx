import { Link } from 'react-router-dom';
import { ShieldAlert, Compass } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card padding="lg" className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Access Restricted</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Your account role does not have permission to view this administrative section.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button variant="outline">Back to Storefront</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card padding="lg" className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-ink-secondary">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Page Not Found</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button>Return Home</Button>
          </Link>
          <Link to="/products">
            <Button variant="outline">Browse Catalog</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
