import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { customersApi } from '@/services/customers.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Skeleton,
} from '@/components/ui';

export const addressSchema = z.object({
  fullName: z.string().min(2, 'Recipient name is required.'),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian phone number.'),
  label: z.string().min(2, 'Label (e.g. Home, Office) is required.'),
  line1: z.string().min(5, 'Street address is required.'),
  line2: z.string().optional(),
  city: z.string().min(2, 'City is required.'),
  state: z.string().min(2, 'State is required.'),
  postalCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code.'),
  country: z.string().min(2),
  isDefault: z.boolean(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export default function AddressBookPage() {
  usePageMeta('Address Book', 'Manage saved delivery addresses.');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: queryKeys.addresses(),
    queryFn: customersApi.listAddresses,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { country: 'India', label: 'Home', isDefault: false },
  });

  const createMutation = useMutation({
    mutationFn: customersApi.createAddress,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      setModalOpen(false);
      reset();
      pushToast({ type: 'success', title: 'Address added' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: customersApi.deleteAddress,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      setDeleteId(null);
      pushToast({ type: 'info', title: 'Address removed' });
    },
  });

  const defaultMutation = useMutation({
    mutationFn: customersApi.setDefaultAddress,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      pushToast({ type: 'success', title: 'Default address updated' });
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Profile', to: '/profile' },
          { label: 'Address Book' },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Saved Delivery Addresses</h1>
          <p className="text-sm text-ink-secondary">Select or manage your shipping locations.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Add New Address
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No saved addresses"
          description="Add a shipping address for faster checkout."
          actionLabel="Add Address"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <Card key={addr.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{addr.label}</span>
                  {addr.isDefault && <Badge variant="accent">Default</Badge>}
                </div>
                <p className="mt-2 text-sm font-medium text-ink">{addr.fullName}</p>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}
                </p>
                <p className="text-sm text-ink-secondary">
                  {addr.city}, {addr.state} — {addr.postalCode}
                </p>
                <p className="mt-1 font-mono text-xs text-ink-muted">{addr.phone}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    onClick={() => defaultMutation.mutate(addr.id)}
                    className="text-xs font-medium text-accent-hover hover:underline"
                  >
                    Set as default
                  </button>
                ) : (
                  <span className="text-xs text-ink-muted">Primary shipping address</span>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteId(addr.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Delivery Address">
        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Full Name" error={errors.fullName?.message} {...register('fullName')} />
            <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          </div>
          <Input label="Address Label" placeholder="Home / Studio" error={errors.label?.message} {...register('label')} />
          <Input label="Address Line 1" error={errors.line1?.message} {...register('line1')} />
          <Input label="Address Line 2 (Optional)" {...register('line2')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="City" error={errors.city?.message} {...register('city')} />
            <Input label="State" error={errors.state?.message} {...register('state')} />
            <Input label="PIN Code" error={errors.postalCode?.message} {...register('postalCode')} />
          </div>
          <Checkbox label="Set as default delivery address" {...register('isDefault')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Save Address
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Delete Address"
        message="Are you sure you want to remove this saved address?"
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
