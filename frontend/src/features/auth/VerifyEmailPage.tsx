import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailWarning } from 'lucide-react';
import { authApi } from '@/services/auth.api';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button, Card, Skeleton } from '@/components/ui';

export default function VerifyEmailPage() {
  usePageMeta('Email Verification', 'Verify your Aurelia Maison email address.');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? 'demo-token';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    authApi
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Verification failed.');
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <Card className="w-full max-w-md text-center" padding="lg">
      {status === 'loading' ? (
        <div className="space-y-4">
          <Skeleton className="mx-auto h-12 w-12 rounded-full" />
          <Skeleton className="mx-auto h-6 w-2/3" />
          <Skeleton className="mx-auto h-4 w-full" />
        </div>
      ) : status === 'success' ? (
        <div className="space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Email Verified</h1>
          <p className="text-sm text-ink-secondary">{message}</p>
          <Link to="/login" className="block pt-2">
            <Button fullWidth>Continue to Sign In</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <MailWarning className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Verification Failed</h1>
          <p className="text-sm text-ink-secondary">{message}</p>
          <Link to="/register" className="block pt-2">
            <Button variant="outline" fullWidth>
              Return to Registration
            </Button>
          </Link>
        </div>
      )}
    </Card>
  );
}
