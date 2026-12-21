import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Heart, MapPin, Package, Shield } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { customersApi } from '@/services/customers.api';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Breadcrumb, Button, Card, Input } from '@/components/ui';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters.'),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Enter current password.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export default function ProfilePage() {
  usePageMeta('My Profile', 'Manage personal information, password, and saved addresses.');
  const { user, updateUser } = useAuthStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
    },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
  });

  const onSaveProfile = async (values: z.infer<typeof profileSchema>) => {
    const updated = await customersApi.updateProfile(values);
    updateUser(updated);
    pushToast({ type: 'success', title: 'Profile updated' });
  };

  const onChangePassword = async (values: z.infer<typeof passwordSchema>) => {
    const res = await customersApi.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
    passwordForm.reset();
    pushToast({ type: 'success', title: 'Password updated', description: res.message });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'My Profile' }]} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink sm:text-3xl">{user?.fullName}</h1>
            <p className="text-sm text-ink-secondary">{user?.email}</p>
          </div>
          <Badge variant="accent">{user?.role}</Badge>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/profile/addresses">
          <Card hoverable padding="sm" className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-accent-hover" />
            <div>
              <p className="text-sm font-semibold text-ink">Address Book</p>
              <p className="text-xs text-ink-muted">Manage shipping destinations</p>
            </div>
          </Card>
        </Link>
        <Link to="/orders">
          <Card hoverable padding="sm" className="flex items-center gap-3">
            <Package className="h-5 w-5 text-accent-hover" />
            <div>
              <p className="text-sm font-semibold text-ink">Order History</p>
              <p className="text-xs text-ink-muted">Track &amp; manage deliveries</p>
            </div>
          </Card>
        </Link>
        <Link to="/wishlist">
          <Card hoverable padding="sm" className="flex items-center gap-3">
            <Heart className="h-5 w-5 text-accent-hover" />
            <div>
              <p className="text-sm font-semibold text-ink">Saved Wishlist</p>
              <p className="text-xs text-ink-muted">View curated favourites</p>
            </div>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold text-ink">Personal Details</h2>
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="mt-4 space-y-4">
            <Input
              label="Full Name"
              error={profileForm.formState.errors.fullName?.message}
              {...profileForm.register('fullName')}
            />
            <Input label="Email Address" value={user?.email ?? ''} disabled />
            <Input
              label="Phone Number"
              error={profileForm.formState.errors.phone?.message}
              {...profileForm.register('phone')}
            />
            <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
              Save Changes
            </Button>
          </form>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-accent-hover" />
            <h2 className="text-lg font-semibold text-ink">Password &amp; Security</h2>
          </div>
          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="mt-4 space-y-4">
            <Input
              label="Current Password"
              type="password"
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register('currentPassword')}
            />
            <Input
              label="New Password"
              type="password"
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword')}
            />
            <Input
              label="Confirm Password"
              type="password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword')}
            />
            <Button type="submit" variant="outline" isLoading={passwordForm.formState.isSubmitting}>
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
