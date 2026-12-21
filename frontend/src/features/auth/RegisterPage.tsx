import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '@/services/auth.api';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Alert, Button, Card, Input } from '@/components/ui';
import { registerSchema, type RegisterFormValues } from './schemas';

export default function RegisterPage() {
  usePageMeta('Create Account', 'Register for an Aurelia Maison account.');
  const navigate = useNavigate();
  const pushToast = useUIStore((s) => s.pushToast);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError('');
    try {
      const res = await authApi.register({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      pushToast({ type: 'success', title: 'Account created', description: res.message });
      navigate('/verify-email?token=demo-verified');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <Card className="w-full max-w-md" padding="lg">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink">Create Account</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Enjoy faster checkout, order tracking, and saved wishlists.
        </p>
      </div>

      {apiError && (
        <Alert variant="error" className="mb-4">
          {apiError}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Full Name"
          placeholder="e.g. Dhrumil Joshi"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+91 98250 11234"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Password"
          type="password"
          placeholder="Min 8 chars, 1 uppercase, 1 number"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm Password"
          type="password"
          placeholder="Repeat password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-accent-hover hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
