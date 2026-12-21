import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '@/services/auth.api';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Alert, Button, Card, Input } from '@/components/ui';
import { forgotPasswordSchema, type ForgotPasswordValues } from './schemas';

export default function ForgotPasswordPage() {
  usePageMeta('Forgot Password', 'Reset your Aurelia Maison password.');
  const [sentMessage, setSentMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    const res = await authApi.forgotPassword(values.email);
    setSentMessage(res.message);
  };

  return (
    <Card className="w-full max-w-md" padding="lg">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink">Forgot Password</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Enter your registered email and we will send a reset link.
        </p>
      </div>

      {sentMessage ? (
        <div className="space-y-4">
          <Alert variant="success" title="Check your inbox">
            {sentMessage}
          </Alert>
          <Link to="/reset-password?token=demo-reset" className="block">
            <Button variant="outline" fullWidth>
              Preview Reset Password Screen
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
            Send Reset Link
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-accent-hover hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}
