import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, DataTable, type DataTableColumn } from '@/components/ui';
import type { ProductReview } from '@/types/entities';
import { RatingStars } from '@/components/common/RatingStars';

export default function AdminReviewsPage() {
  usePageMeta('Review Moderation');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.adminReviews(),
    queryFn: adminApi.listReviews,
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      adminApi.moderateReview(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminReviews() });
      pushToast({ type: 'success', title: 'Review moderation saved' });
    },
  });

  const columns: DataTableColumn<ProductReview>[] = [
    { key: 'author', header: 'Customer', render: (r) => r.authorName },
    { key: 'rating', header: 'Rating', render: (r) => <RatingStars rating={r.rating} /> },
    {
      key: 'review',
      header: 'Review',
      render: (r) => (
        <div className="max-w-md">
          <p className="font-medium">{r.title}</p>
          <p className="truncate text-xs text-ink-secondary">{r.comment}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'APPROVED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Moderate',
      align: 'right',
      render: (r) => (
        <div className="inline-flex gap-2">
          <Button size="sm" variant="outline" onClick={() => moderateMutation.mutate({ id: r.id, status: 'APPROVED' })}>
            Approve
          </Button>
          <Button size="sm" variant="ghost" onClick={() => moderateMutation.mutate({ id: r.id, status: 'REJECTED' })}>
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Customer Reviews</h1>
        <p className="text-sm text-ink-secondary">Approve verified customer feedback before public display.</p>
      </div>
      <DataTable columns={columns} data={data} rowKey={(r) => r.id} isLoading={isLoading} />
    </div>
  );
}
