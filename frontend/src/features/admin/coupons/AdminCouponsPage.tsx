import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, Input, Modal, Select, type DataTableColumn } from '@/components/ui';
import type { Coupon } from '@/types/entities';
import { formatDate, formatINR } from '@/utils/format';

const couponSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters.'),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.coerce.number().min(1, 'Discount value required.'),
  minOrderAmount: z.coerce.number().min(0),
  maxDiscount: z.coerce.number().optional(),
  usageLimit: z.coerce.number().min(1),
  expiresAt: z.string().min(1, 'Expiry date required.'),
});

export default function AdminCouponsPage() {
  usePageMeta('Admin Coupons');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [open, setOpen] = useState(false);

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminCoupons(),
    queryFn: adminApi.listCoupons,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof couponSchema>>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      type: 'PERCENTAGE',
      value: 15,
      minOrderAmount: 5000,
      usageLimit: 100,
      expiresAt: '2027-03-31',
    },
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createCoupon,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminCoupons() });
      setOpen(false);
      reset();
      pushToast({ type: 'success', title: 'Coupon created' });
    },
  });

  const columns: DataTableColumn<Coupon>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-bold">{r.code}</span> },
    {
      key: 'discount',
      header: 'Discount',
      render: (r) => (r.type === 'PERCENTAGE' ? `${r.value}%` : formatINR(r.value)),
    },
    { key: 'min', header: 'Min Order', render: (r) => <span className="font-mono">{formatINR(r.minOrderAmount)}</span> },
    { key: 'usage', header: 'Usage', render: (r) => `${r.usedCount} / ${r.usageLimit}` },
    { key: 'expiry', header: 'Expires', render: (r) => formatDate(r.expiresAt) },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'neutral'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Coupons &amp; Promotions</h1>
          <p className="text-sm text-ink-secondary">Configure percentage and flat promotional codes.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Create Coupon
        </Button>
      </div>

      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Promotional Coupon">
        <form
          onSubmit={handleSubmit((vals) =>
            createMutation.mutate({
              code: vals.code.toUpperCase(),
              type: vals.type,
              value: vals.value,
              minOrderAmount: vals.minOrderAmount,
              maxDiscount: vals.maxDiscount || undefined,
              usageLimit: vals.usageLimit,
              expiresAt: new Date(vals.expiresAt).toISOString(),
              isActive: true,
            })
          )}
          className="space-y-4"
        >
          <Input label="Coupon Code" placeholder="FESTIVE15" error={errors.code?.message} {...register('code')} />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Type"
              options={[
                { label: 'Percentage (%)', value: 'PERCENTAGE' },
                { label: 'Fixed Amount (₹)', value: 'FIXED' },
              ]}
              {...register('type')}
            />
            <Input label="Value" type="number" error={errors.value?.message} {...register('value')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Min Order Amount (₹)" type="number" {...register('minOrderAmount')} />
            <Input label="Max Discount Cap (₹)" type="number" {...register('maxDiscount')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Usage Limit" type="number" {...register('usageLimit')} />
            <Input label="Expiry Date" type="date" error={errors.expiresAt?.message} {...register('expiresAt')} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending}>Create Coupon</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
