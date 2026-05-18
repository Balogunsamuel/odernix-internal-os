import { useEffect, useState, useMemo } from 'react';
import {
  FileText,
  Box,
  DollarSign,
  Clock,
  MapPin,
  CheckSquare,
  FolderKanban,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/shared/StatCard';
import { QuickActionCard } from '@/components/shared/QuickActionCard';
import { HelpTooltip } from '@/components/shared/HelpTooltip';
import api from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import type { DashboardData } from '@odernix/shared';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function DashboardPage() {
  const { user, hasRole } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const isStaff = user?.role === 'STAFF';
  const isManagement = hasRole(['ADMIN', 'MD']);

  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        const response = await api.get('/dashboard', { signal: controller.signal });
        if (!controller.signal.aborted) {
          setData(response.data.data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Failed to fetch dashboard:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, []);

  const chartData = useMemo(() =>
    data?.production.trend.map((item) => ({
      ...item,
      date: new Date(item.date).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric' }),
    })) || [],
    [data?.production.trend]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted">Failed to load dashboard data</p>
      </div>
    );
  }

  // Check if current user has submitted their report this month
  const hasSubmittedReport = !data.reports.missing.some(
    (missing) => missing.id === user?.id
  );

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-text-primary">
              Good {getTimeOfDay()}, {user?.name?.split(' ')[0]}
            </h1>
            <p className="text-sm text-text-muted">
              {new Date().toLocaleDateString('en-NG', { weekday: 'long', month: 'long', day: 'numeric' })} &bull; Here&apos;s your overview
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-up" style={{ animationDelay: '0.05s' }}>
        {isStaff && !hasSubmittedReport && (
          <QuickActionCard
            icon={FileText}
            label="Submit Report"
            description="Due by 30th"
            href="/reports"
            variant="warning"
          />
        )}
        <QuickActionCard
          icon={MapPin}
          label="Log Site Activity"
          href="/site-logs"
        />
        <QuickActionCard
          icon={Box}
          label="Log Production"
          href="/production"
        />
        {isManagement && data.pendingPlans > 0 && (
          <QuickActionCard
            icon={FolderKanban}
            label={`${data.pendingPlans} Pending`}
            description="Resource plans"
            href="/resource-plans?status=PENDING"
            variant="info"
          />
        )}
        {isManagement && data.openActions.overdue > 0 && (
          <QuickActionCard
            icon={CheckSquare}
            label={`${data.openActions.overdue} Overdue`}
            description="Action items"
            href="/actions?status=OVERDUE"
            variant="warning"
          />
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 animate-fade-up" style={{ animationDelay: '0.1s' }}>
        <StatCard
          title={
            <span className="flex items-center">
              Reports Submitted
              <HelpTooltip content="Staff members who submitted their monthly activity report." />
            </span>
          }
          value={`${data.reports.submitted}/${data.reports.total}`}
          subtitle="This month (staff)"
          icon={FileText}
          variant={data.reports.missing.length === 0 ? 'success' : 'warning'}
        />
        <StatCard
          title="Blocks Produced"
          value={data.production.totalBlocks.toLocaleString()}
          subtitle="This month"
          icon={Box}
          variant="accent"
        />
        <StatCard
          title={
            <span className="flex items-center">
              Avg Cost/Block
              <HelpTooltip content="Total production costs divided by blocks made. Target: below ₦800 market rate." />
            </span>
          }
          value={formatCurrency(data.production.avgCostPerBlock)}
          subtitle={`Market: ${formatCurrency(800)}`}
          icon={DollarSign}
          variant={data.production.avgCostPerBlock < 800 ? 'success' : 'danger'}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6 animate-fade-up" style={{ animationDelay: '0.15s' }}>
        {/* Production Chart */}
        <Card className="xl:col-span-2">
          <CardHeader className="pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Box className="h-4 w-4 sm:h-5 sm:w-5 text-accent" />
              Block Production Trend
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[250px] sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorBlocks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1c2438',
                      border: '1px solid #1e293b',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                    }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <ReferenceLine
                    y={260}
                    stroke="#22c55e"
                    strokeDasharray="5 5"
                    label={{ value: 'Target: 260', fill: '#22c55e', fontSize: 12 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="blocks"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorBlocks)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Action Items */}
        <Card>
          <CardHeader className="pb-2 sm:pb-4">
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 sm:h-5 sm:w-5 text-accent" />
                Action Items
              </span>
              <Badge variant={data.openActions.overdue > 0 ? 'danger' : 'secondary'}>
                {data.openActions.total} open
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-background-elevated">
                <span className="text-sm text-text-secondary">Overdue</span>
                <span className={`font-mono font-medium ${data.openActions.overdue > 0 ? 'text-danger' : 'text-success'}`}>
                  {data.openActions.overdue}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-background-elevated">
                <span className="text-sm text-text-secondary">Critical</span>
                <span className={`font-mono font-medium ${data.openActions.critical > 0 ? 'text-warning' : 'text-text-primary'}`}>
                  {data.openActions.critical}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-background-elevated">
                <span className="text-sm text-text-secondary">Pending Plans</span>
                <span className="font-mono font-medium text-accent">
                  {data.pendingPlans}
                </span>
              </div>
            </div>
            <Button variant="outline" className="w-full mt-4" asChild>
              <a href="/actions">View All Actions</a>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Site Logs */}
      <Card className="animate-fade-up" style={{ animationDelay: '0.2s' }}>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-accent" />
            Recent Site Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentLogs.length === 0 ? (
            <p className="text-text-muted text-center py-8">No recent site logs</p>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {data.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-background-elevated hover:bg-border/50 transition-colors"
                >
                  <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 flex-shrink-0">
                    <MapPin className="h-5 w-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{log.site}</Badge>
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(log.date)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-text-primary line-clamp-2">{log.activity}</p>
                    <p className="text-xs text-text-muted mt-1">by {log.userName}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
