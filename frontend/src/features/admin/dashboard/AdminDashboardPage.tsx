import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '@/services/admin.api';
import { queryKeys } from '@/lib/query-client';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Badge, Card, Skeleton } from '@/components/ui';
import { formatDate, formatINR } from '@/utils/format';

export default function AdminDashboardPage() {
  usePageMeta('Admin Dashboard', 'Sales analytics, revenue charts, and operational overview.');

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.adminAnalytics('30d'),
    queryFn: adminApi.getAnalyticsOverview,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const kpis = [
    { label: 'Total Revenue', value: formatINR(data.totalRevenue), icon: IndianRupee, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Total Orders', value: String(data.totalOrders), icon: ShoppingCart, tone: 'text-blue-700 bg-blue-50' },
    { label: 'Total Customers', value: String(data.totalCustomers), icon: Users, tone: 'text-violet-700 bg-violet-50' },
    { label: 'Total Products', value: String(data.totalProducts), icon: Package, tone: 'text-slate-700 bg-slate-100' },
    { label: 'Pending Orders', value: String(data.pendingOrders), icon: Clock, tone: 'text-amber-700 bg-amber-50' },
    { label: 'Low-Stock SKUs', value: String(data.lowStockCount), icon: AlertTriangle, tone: 'text-red-700 bg-red-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Executive Overview</h1>
          <p className="text-sm text-ink-secondary">
            Real-time revenue, inventory health, and fulfillment snapshot.
          </p>
        </div>
        <Link to="/admin/analytics" className="text-sm font-medium text-accent-hover hover:underline">
          View Detailed Reports →
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} padding="sm" className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  {kpi.label}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">{kpi.value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${kpi.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Recharts Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-base font-semibold text-ink">Revenue Trend (Last 6 Months)</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12 }} />
                <RechartsTooltip formatter={(v: number) => formatINR(v)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#b47b2b"
                  fill="#f7efe2"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-ink">Order Status Distribution</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.orderStatusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#111827" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-accent-hover hover:underline">
              All Orders →
            </Link>
          </div>
          <div className="divide-y divide-border text-sm">
            {data.recentOrders.map((ord) => (
              <div key={ord.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link
                    to={`/admin/orders/${ord.id}`}
                    className="font-mono font-semibold text-ink hover:text-accent-hover"
                  >
                    {ord.orderNumber}
                  </Link>
                  <p className="text-xs text-ink-muted">
                    {ord.customerName} · {formatDate(ord.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={ord.status === 'DELIVERED' ? 'success' : 'info'}>
                    {ord.status}
                  </Badge>
                  <span className="font-mono font-semibold">{formatINR(ord.grandTotal)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-base font-semibold text-ink">Top-Selling Products</h2>
            <ul className="space-y-3 text-sm">
              {data.topProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{p.name}</p>
                    <p className="text-xs text-ink-muted">{p.sales} units sold</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-ink">
                    {formatINR(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Low-Stock Alerts</h2>
              <Link to="/admin/inventory" className="text-xs font-medium text-accent-hover hover:underline">
                Restock
              </Link>
            </div>
            <ul className="space-y-2 text-xs">
              {data.lowStockAlerts.map((alert) => (
                <li
                  key={alert.sku}
                  className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-red-900"
                >
                  <div>
                    <p className="font-semibold">{alert.productName}</p>
                    <p className="font-mono opacity-80">{alert.sku}</p>
                  </div>
                  <Badge variant="danger">{alert.stock} left</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
