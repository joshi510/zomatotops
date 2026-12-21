import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '@/services/auth.api';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Alert, Button, Card, Input } from '@/components/ui';
import { resetPasswordSchema, type ResetPasswordValues } from './schemas';

export default function ResetPasswordPage() {
  usePageMeta('Reset Password', 'Set a new password for your Aurelia Maison account.');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();
  const pushToast = useUIStore((s) => s.pushToast);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    setErrorMsg('');
    try {
      const res = await authApi.resetPassword({ token, newPassword: values.newPassword });
      pushToast({ type: 'success', title: 'Password updated', description: res.message });
      navigate('/login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  return (
    <Card className="w-full max-w-md" padding="lg">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink">Reset Password</h1>
        <p className="mt-1 text-sm text-ink-secondary">Choose a strong new password.</p>
      </div>

      {!token && (
        <Alert variant="warning" className="mb-4">
          Missing reset token. Please request a new link from{' '}
          <Link to="/forgot-password" className="underline">
            Forgot Password
          </Link>
          .
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="error" className="mb-4">
          {errorMsg}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="New Password"
          type="password"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Confirm New Password"
          type="password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting} disabled={!token}>
          Update Password
        </Button>
      </form>
    </Card>
  );
}
