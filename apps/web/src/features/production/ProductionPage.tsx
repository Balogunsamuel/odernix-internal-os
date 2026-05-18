import { useEffect, useState, useMemo } from 'react';
import { Plus, Box, TrendingUp, DollarSign, Target } from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { StatCard } from '@/components/shared/StatCard';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { ProductionLog, ProductionStats, ProductionAnalysis } from '@odernix/shared';

const MARKET_RATE = 800;
const DAILY_TARGET = 260;

export function ProductionPage() {
  const [logs, setLogs] = useState<ProductionLog[]>([]);
  const [stats, setStats] = useState<ProductionStats | null>(null);
  const [, setAnalysis] = useState<(ProductionAnalysis & { totalBlocks: number }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    blocksProduced: 0,
    cementUsed: 0,
    labourCost: 0,
    otherCosts: 0,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Calculated values
  const totalCost = formData.labourCost + formData.otherCosts;
  const costPerBlock = formData.blocksProduced > 0 ? totalCost / formData.blocksProduced : 0;

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const [logsRes, statsRes, analysisRes] = await Promise.all([
          api.get('/production', { signal: controller.signal }),
          api.get('/production/stats', { signal: controller.signal }),
          api.get('/production/analysis', { signal: controller.signal }),
        ]);
        if (!controller.signal.aborted) {
          setLogs(logsRes.data.data);
          setStats(statsRes.data.data);
          setAnalysis(analysisRes.data.data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Failed to fetch production data:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, []);

  const refetchData = async () => {
    const [logsRes, statsRes, analysisRes] = await Promise.all([
      api.get('/production'),
      api.get('/production/stats'),
      api.get('/production/analysis'),
    ]);
    setLogs(logsRes.data.data);
    setStats(statsRes.data.data);
    setAnalysis(analysisRes.data.data);
  };

  const handleSubmitLog = async () => {
    if (formData.blocksProduced < 1) {
      toast({ title: 'Blocks produced must be at least 1', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/production', formData);
      toast({ title: 'Production log created', variant: 'success' });
      setShowCreateDialog(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        blocksProduced: 0,
        cementUsed: 0,
        labourCost: 0,
        otherCosts: 0,
        notes: '',
      });
      refetchData();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = useMemo(() =>
    stats?.trend.map((item) => ({
      ...item,
      displayDate: new Date(item.date).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric' }),
      target: DAILY_TARGET,
    })) || [],
    [stats?.trend]
  );

  const costBreakdownData = useMemo(() =>
    logs.slice(0, 10).map((log) => ({
      date: new Date(log.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }),
      labour: Number(log.labourCost),
      other: Number(log.otherCosts),
    })),
    [logs]
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Block Production</h1>
          <p className="text-sm sm:text-base text-text-muted">Track and analyze block production metrics</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add Production
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
        </div>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList className="w-full sm:w-auto flex">
            <TabsTrigger value="overview" className="flex-1 sm:flex-none text-xs sm:text-sm">Overview</TabsTrigger>
            <TabsTrigger value="analytics" className="flex-1 sm:flex-none text-xs sm:text-sm">Analytics</TabsTrigger>
            {/* {hasRole(['ADMIN', 'MD']) && (
              <TabsTrigger value="decision">MD Decision</TabsTrigger>
            )} */}
            <TabsTrigger value="logs" className="flex-1 sm:flex-none text-xs sm:text-sm">All Logs</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-4 space-y-4 sm:space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              <StatCard
                title="Total Blocks"
                value={stats?.totalBlocks.toLocaleString() || 0}
                subtitle="This month"
                icon={Box}
                variant="accent"
              />
              <StatCard
                title="Avg Cost/Block"
                value={formatCurrency(stats?.avgCostPerBlock || 0)}
                subtitle={`Market: ${formatCurrency(MARKET_RATE)}`}
                icon={DollarSign}
                variant={(stats?.avgCostPerBlock || 0) < MARKET_RATE ? 'success' : 'danger'}
              />
              <StatCard
                title="Max Day"
                value={stats?.maxDayProduction || 0}
                subtitle="blocks produced"
                icon={TrendingUp}
                variant="default"
              />
              <StatCard
                title="Consistency"
                value={`${stats?.consistencyScore || 0}%`}
                subtitle={`Days >= ${DAILY_TARGET} target`}
                icon={Target}
                variant={(stats?.consistencyScore || 0) >= 70 ? 'success' : 'warning'}
              />
            </div>

            {/* Production Chart */}
            <Card>
              <CardHeader className="pb-2 sm:pb-4">
                <CardTitle className="text-base sm:text-lg">Daily Production vs Target</CardTitle>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                <div className="h-[250px] sm:h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorBlocks" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="displayDate" stroke="#64748b" fontSize={12} />
                      <YAxis stroke="#64748b" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1c2438',
                          border: '1px solid #1e293b',
                          borderRadius: '8px',
                        }}
                      />
                      <ReferenceLine
                        y={DAILY_TARGET}
                        stroke="#22c55e"
                        strokeDasharray="5 5"
                        label={{ value: `Target: ${DAILY_TARGET}`, fill: '#22c55e', fontSize: 11 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="blocks"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        fill="url(#colorBlocks)"
                        name="Blocks Produced"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="mt-4 space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {/* Cost Breakdown */}
              <Card>
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">Daily Cost Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="px-2 sm:px-6">
                  <div className="h-[250px] sm:h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costBreakdownData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1c2438',
                            border: '1px solid #1e293b',
                            borderRadius: '8px',
                          }}
                          formatter={(value: number) => formatCurrency(value)}
                        />
                        <Legend />
                        <Bar dataKey="labour" name="Labour Cost" fill="#3b82f6" stackId="a" />
                        <Bar dataKey="other" name="Other Costs" fill="#f97316" stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Cost per Block Trend */}
              <Card>
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">Cost per Block Trend</CardTitle>
                </CardHeader>
                <CardContent className="px-2 sm:px-6">
                  <div className="h-[250px] sm:h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="displayDate" stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₦${v}`} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1c2438',
                            border: '1px solid #1e293b',
                            borderRadius: '8px',
                          }}
                          formatter={(value: number) => formatCurrency(value)}
                        />
                        <ReferenceLine
                          y={MARKET_RATE}
                          stroke="#ef4444"
                          strokeDasharray="5 5"
                          label={{ value: `Market: ₦${MARKET_RATE}`, fill: '#ef4444', fontSize: 11 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="costPerBlock"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          fill="url(#colorCost)"
                          name="Cost/Block"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* MD Decision Tab - Commented out
          {hasRole(['ADMIN', 'MD']) && (
            <TabsContent value="decision" className="mt-4 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Internal Production vs Market Purchase</CardTitle>
                  <CardDescription>Cost analysis for decision making</CardDescription>
                </CardHeader>
                <CardContent>
                  {analysis && (
                    <div className="space-y-6">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-border">
                              <th className="text-left py-3 px-4 text-text-muted font-medium">Metric</th>
                              <th className="text-right py-3 px-4 text-text-muted font-medium">Internal Production</th>
                              <th className="text-right py-3 px-4 text-text-muted font-medium">Market Purchase</th>
                              <th className="text-right py-3 px-4 text-text-muted font-medium">Difference</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-border">
                              <td className="py-3 px-4 text-text-primary">Cost per Block</td>
                              <td className="py-3 px-4 text-right font-mono text-accent">
                                {formatCurrency(analysis.internalCost)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-text-primary">
                                {formatCurrency(analysis.marketRate)}
                              </td>
                              <td className={`py-3 px-4 text-right font-mono ${analysis.savingsPerBlock > 0 ? 'text-success' : 'text-danger'}`}>
                                {analysis.savingsPerBlock > 0 ? '-' : '+'}{formatCurrency(Math.abs(analysis.savingsPerBlock))}
                              </td>
                            </tr>
                            <tr className="border-b border-border">
                              <td className="py-3 px-4 text-text-primary">
                                Total ({analysis.totalBlocks.toLocaleString()} blocks)
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-accent">
                                {formatCurrency(analysis.internalCost * analysis.totalBlocks)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-text-primary">
                                {formatCurrency(analysis.marketRate * analysis.totalBlocks)}
                              </td>
                              <td className={`py-3 px-4 text-right font-mono ${analysis.totalSavings > 0 ? 'text-success' : 'text-danger'}`}>
                                {analysis.totalSavings > 0 ? '-' : '+'}{formatCurrency(Math.abs(analysis.totalSavings))}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div className={`p-4 rounded-lg ${analysis.internalCost < analysis.marketRate ? 'bg-success/10 border border-success/20' : 'bg-warning/10 border border-warning/20'}`}>
                        <div className="flex items-start gap-3">
                          {analysis.internalCost < analysis.marketRate ? (
                            <TrendingUp className="h-5 w-5 text-success mt-0.5" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                          )}
                          <div>
                            <p className={`font-medium ${analysis.internalCost < analysis.marketRate ? 'text-success' : 'text-warning'}`}>
                              Recommendation
                            </p>
                            <p className="text-sm text-text-secondary mt-1">{analysis.recommendation}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
          */}

          {/* Logs Tab */}
          <TabsContent value="logs" className="mt-4">
            <Card>
              <CardHeader className="pb-2 sm:pb-4">
                <CardTitle className="text-base sm:text-lg">Production Logs</CardTitle>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                {/* Mobile Card View */}
                <div className="space-y-3 sm:hidden">
                  {logs.map((log) => (
                    <div key={log.id} className="p-3 rounded-lg bg-background-elevated border border-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-text-primary">{formatDate(log.date)}</span>
                        <Badge variant={log.blocksProduced >= DAILY_TARGET ? 'success' : 'warning'}>
                          {log.blocksProduced} blocks
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-text-muted">Cement:</span>
                          <span className="ml-1 font-mono text-text-secondary">{log.cementUsed} bags</span>
                        </div>
                        <div>
                          <span className="text-text-muted">Labour:</span>
                          <span className="ml-1 font-mono text-text-secondary">{formatCurrency(Number(log.labourCost))}</span>
                        </div>
                        <div>
                          <span className="text-text-muted">Other:</span>
                          <span className="ml-1 font-mono text-text-secondary">{formatCurrency(Number(log.otherCosts))}</span>
                        </div>
                      </div>
                      {log.notes && (
                        <p className="mt-2 text-xs text-text-muted line-clamp-2">{log.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
                {/* Desktop Table View */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-text-muted font-medium text-sm">Date</th>
                        <th className="text-right py-3 px-4 text-text-muted font-medium text-sm">Blocks</th>
                        <th className="text-right py-3 px-4 text-text-muted font-medium text-sm">Cement</th>
                        <th className="text-right py-3 px-4 text-text-muted font-medium text-sm">Labour Cost</th>
                        <th className="text-right py-3 px-4 text-text-muted font-medium text-sm">Other Costs</th>
                        <th className="text-left py-3 px-4 text-text-muted font-medium text-sm">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id} className="border-b border-border hover:bg-background-elevated/50">
                          <td className="py-3 px-4 text-text-primary text-sm">{formatDate(log.date)}</td>
                          <td className="py-3 px-4 text-right font-mono">
                            <Badge variant={log.blocksProduced >= DAILY_TARGET ? 'success' : 'warning'}>
                              {log.blocksProduced}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-text-secondary text-sm">
                            {log.cementUsed} bags
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-text-secondary text-sm">
                            {formatCurrency(Number(log.labourCost))}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-text-secondary text-sm">
                            {formatCurrency(Number(log.otherCosts))}
                          </td>
                          <td className="py-3 px-4 text-text-muted text-sm max-w-[200px] truncate">
                            {log.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Create Production Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Production Log</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Blocks Produced</Label>
                <Input
                  type="number"
                  min="1"
                  value={formData.blocksProduced || ''}
                  onChange={(e) => setFormData({ ...formData, blocksProduced: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cement Used (bags)</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.cementUsed || ''}
                  onChange={(e) => setFormData({ ...formData, cementUsed: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Labour Cost (₦)</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.labourCost || ''}
                  onChange={(e) => setFormData({ ...formData, labourCost: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Other Costs (₦)</Label>
              <Input
                type="number"
                min="0"
                value={formData.otherCosts || ''}
                onChange={(e) => setFormData({ ...formData, otherCosts: parseFloat(e.target.value) || 0 })}
              />
            </div>

            {/* Live Calculation */}
            <div className="p-4 rounded-lg bg-background-elevated space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Total Cost:</span>
                <span className="font-mono text-text-primary">{formatCurrency(totalCost)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Cost per Block:</span>
                <span className={`font-mono font-medium ${costPerBlock < MARKET_RATE ? 'text-success' : 'text-danger'}`}>
                  {formatCurrency(costPerBlock)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Market Rate:</span>
                <span className="font-mono text-text-secondary">{formatCurrency(MARKET_RATE)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                placeholder="Any additional notes..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleSubmitLog} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? 'Creating...' : 'Create Log'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
