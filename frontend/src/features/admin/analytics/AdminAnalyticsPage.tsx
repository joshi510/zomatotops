import { useQuery } from '@tanstack/react-query';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Card, Skeleton } from '@/components/ui';
import { formatINR } from '@/utils/format';

export default function AdminAnalyticsPage() {
  usePageMeta('Reports & Analytics');
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.adminAnalytics('30d'),
    queryFn: adminApi.getAnalyticsOverview,
  });

  if (isLoading || !data) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Reports &amp; Analytics</h1>
        <p className="text-sm text-ink-secondary">Monthly order volume and revenue performance.</p>
      </div>

      <Card>
        <h2 className="text-base font-semibold text-ink">Monthly Revenue vs Order Count</h2>
        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="month" />
              <YAxis yAxisId="left" tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
              <YAxis yAxisId="right" orientation="right" />
              <RechartsTooltip
                formatter={(val: number, name: string) =>
                  name === 'revenue' ? formatINR(val) : val
                }
              />
              <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#b47b2b" strokeWidth={2.5} />
              <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#111827" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
