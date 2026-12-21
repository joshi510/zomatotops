import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/services/admin.api';
import { useUIStore } from '@/store/ui.store';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Button, Card, Skeleton } from '@/components/ui';

export default function AdminBannersPage() {
  usePageMeta('Admin Banners');
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const { data = [], isLoading } = useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: adminApi.listBanners,
  });

  const toggleMutation = useMutation({
    mutationFn: adminApi.toggleBanner,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'banners'] });
      qc.invalidateQueries({ queryKey: ['banners'] });
      pushToast({ type: 'success', title: 'Banner visibility updated' });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Storefront Banners</h1>
        <p className="text-sm text-ink-secondary">Control active hero and promotional banners.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {data.map((banner) => (
            <Card key={banner.id} padding="none" className="overflow-hidden">
              <img src={banner.imageUrl} alt={banner.title} className="h-44 w-full object-cover" />
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <Badge variant="accent">{banner.placement}</Badge>
                  <Badge variant={banner.isActive ? 'success' : 'neutral'}>
                    {banner.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <h2 className="font-display text-lg font-bold text-ink">{banner.title}</h2>
                <p className="text-sm text-ink-secondary">{banner.subtitle}</p>
                <Button variant="outline" size="sm" onClick={() => toggleMutation.mutate(banner.id)}>
                  {banner.isActive ? 'Disable Banner' : 'Enable Banner'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
