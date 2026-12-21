import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '@/services/auth.api';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Alert, Button, Card, Input } from '@/components/ui';
import { loginSchema, type LoginFormValues } from './schemas';

export default function LoginPage() {
  usePageMeta('Sign In', 'Sign in to your Aurelia Maison customer or admin account.');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useUIStore((s) => s.pushToast);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setApiError('');
    try {
      const session = await authApi.login(values);
      setSession(session);
      pushToast({
        type: 'success',
        title: `Welcome back, ${session.user.fullName.split(' ')[0]}`,
      });
      if (redirect) {
        navigate(redirect, { replace: true });
      } else if (session.user.role === 'ADMIN' || session.user.role === 'STAFF') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'Password123', { shouldValidate: true });
  };

  return (
    <Card className="w-full max-w-md" padding="lg">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink">Sign In</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Access your orders, saved addresses, and wishlist.
        </p>
      </div>

      {apiError && (
        <Alert variant="error" className="mb-4">
          {apiError}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-medium text-accent-hover hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Sign In
        </Button>
      </form>

      <div className="mt-6 rounded-lg border border-border bg-subtle/60 p-3.5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Quick Demo Accounts (Mock Mode)
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => fillDemo('customer@aurelia.in')}>
            Customer
          </Button>
          <Button size="sm" variant="outline" onClick={() => fillDemo('admin@aurelia.in')}>
            Admin
          </Button>
          <Button size="sm" variant="outline" onClick={() => fillDemo('staff@aurelia.in')}>
            Staff
          </Button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-ink-secondary">
        New to Aurelia Maison?{' '}
        <Link to="/register" className="font-semibold text-accent-hover hover:underline">
          Create an account
        </Link>
      </p>
    </Card>
  );
}
