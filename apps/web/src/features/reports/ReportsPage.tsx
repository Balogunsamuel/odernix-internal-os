import { useEffect, useState } from 'react';
import { Plus, Search, Filter, FileText, Check, AlertCircle, Calendar, Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import api, { getErrorMessage } from '@/lib/api';
import { getCurrentMonthYear, getMonthOptions } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/hooks/use-toast';
import type { MonthlyReport, MissingReportUser } from '@odernix/shared';

export function ReportsPage() {
  const { user, hasRole } = useAuthStore();
  const [reports, setReports] = useState<MonthlyReport[]>([]);
  const [missingUsers, setMissingUsers] = useState<MissingReportUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const currentPeriod = getCurrentMonthYear();
  const monthOptions = getMonthOptions(6);
  const [selectedMonth, setSelectedMonth] = useState(`${currentPeriod.month}-${currentPeriod.year}`);
  const [formData, setFormData] = useState({
    activities: '',
    challenges: '',
    nextPlan: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Only STAFF can submit reports
  const isStaff = user?.role === 'STAFF';
  const isManagement = hasRole(['ADMIN', 'MD']);

  const fetchData = async () => {
    try {
      const [reportsRes, missingRes] = await Promise.all([
        api.get('/reports'),
        api.get('/reports/missing'),
      ]);
      setReports(reportsRes.data.data);
      setMissingUsers(missingRes.data.data);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmitReport = async () => {
    if (!formData.activities || !formData.challenges || !formData.nextPlan) {
      toast({ title: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    const [month, year] = selectedMonth.split('-').map(Number);

    setSubmitting(true);
    try {
      await api.post('/reports', {
        month,
        year,
        ...formData,
      });
      toast({ title: 'Report submitted successfully', variant: 'success' });
      setShowCreateDialog(false);
      setFormData({ activities: '', challenges: '', nextPlan: '' });
      fetchData();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (reportId: string, status: string) => {
    try {
      await api.patch(`/reports/${reportId}/status`, { status });
      toast({ title: 'Status updated', variant: 'success' });
      fetchData();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const filteredReports = reports.filter((report) => {
    if (selectedStatus !== 'all' && report.status !== selectedStatus) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        report.user?.name.toLowerCase().includes(query) ||
        report.monthLabel.toLowerCase().includes(query) ||
        report.activities.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const statusBadgeVariant = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'info';
      case 'REVIEWED': return 'warning';
      case 'ACKNOWLEDGED': return 'success';
      default: return 'secondary';
    }
  };

  // Check if current user has submitted this month
  const hasSubmittedThisMonth = reports.some(
    (r) => r.userId === user?.id && r.month === currentPeriod.month && r.year === currentPeriod.year
  );

  // Get current user's report status
  const currentUserReport = reports.find(
    (r) => r.userId === user?.id && r.month === currentPeriod.month && r.year === currentPeriod.year
  );

  // Calculate days until deadline
  const now = new Date();
  const isFebruary = currentPeriod.month === 2;
  const dueDay = isFebruary ? 28 : 30;
  const dueDate = new Date(currentPeriod.year, currentPeriod.month - 1, dueDay);
  const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Staff Report Status Banner */}
      {isStaff && (
        <Card className={`animate-fade-up ${hasSubmittedThisMonth ? 'bg-success/5 border-success/20' : 'bg-warning/5 border-warning/20'}`}>
          <CardContent className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {hasSubmittedThisMonth ? (
                <>
                  <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
                  <div>
                    <p className="font-medium text-text-primary">Report Submitted</p>
                    <p className="text-sm text-text-muted">
                      Status: {currentUserReport?.status || 'SUBMITTED'}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Clock className="h-5 w-5 text-warning flex-shrink-0" />
                  <div>
                    <p className="font-medium text-text-primary">Report Not Submitted</p>
                    <p className="text-sm text-text-muted">
                      {daysUntilDue > 0 ? `${daysUntilDue} days until deadline` : 'Deadline passed'}
                    </p>
                  </div>
                </>
              )}
            </div>
            {!hasSubmittedThisMonth && (
              <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
                Submit Now
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Monthly Reports</h1>
          <p className="text-sm sm:text-base text-text-muted">{currentPeriod.label}</p>
        </div>
        {isStaff && !hasSubmittedThisMonth && (
          <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Submit Report
          </Button>
        )}
        {isManagement && (
          <div className="flex items-center gap-2 text-sm text-text-muted">
            <Calendar className="h-4 w-4" />
            <span>Review Mode</span>
          </div>
        )}
      </div>

      {/* Info banner for management */}
      {isManagement && (
        <Card className="bg-info/5 border-info/20">
          <CardContent className="py-3 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-info" />
            <span className="text-sm text-text-secondary">
              As {user?.role === 'MD' ? 'Managing Director' : 'Admin'}, you can review and acknowledge staff reports. Only staff members submit reports.
            </span>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="all">
        <TabsList className="w-full sm:w-auto flex">
          <TabsTrigger value="all" className="flex-1 sm:flex-none text-xs sm:text-sm">All Reports</TabsTrigger>
          <TabsTrigger value="missing" className="relative flex-1 sm:flex-none text-xs sm:text-sm">
            Missing
            {missingUsers.length > 0 && (
              <Badge variant="danger" className="ml-1 sm:ml-2 text-[10px] sm:text-xs">
                {missingUsers.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <Input
                placeholder="Search reports..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full sm:w-40">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="REVIEWED">Reviewed</SelectItem>
                <SelectItem value="ACKNOWLEDGED">Acknowledged</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reports List */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-fade-up">
              <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-accent" />
              </div>
              <h3 className="text-lg font-medium text-text-primary">No reports submitted this month</h3>
              <p className="mt-2 text-sm text-text-muted max-w-sm">
                {isStaff
                  ? 'Submit your monthly report to share your progress with management.'
                  : 'Staff members will submit their reports here for review.'}
              </p>
              {isStaff && !hasSubmittedThisMonth && (
                <Button onClick={() => setShowCreateDialog(true)} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Submit Your Report
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {filteredReports.map((report) => (
                <Card key={report.id}>
                  <CardHeader className="pb-2 sm:pb-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <CardTitle className="text-base sm:text-lg">{report.user?.name}</CardTitle>
                        <p className="text-xs sm:text-sm text-text-muted">
                          {report.user?.department} • {report.monthLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={statusBadgeVariant(report.status)} className="text-xs">
                          {report.status}
                        </Badge>
                        {isManagement && report.status === 'SUBMITTED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateStatus(report.id, 'REVIEWED')}
                            className="h-7 text-xs"
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Review
                          </Button>
                        )}
                        {isManagement && report.status === 'REVIEWED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateStatus(report.id, 'ACKNOWLEDGED')}
                            className="h-7 text-xs"
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Acknowledge
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid gap-3 sm:gap-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-accent mb-1">Activities</p>
                        <p className="text-xs sm:text-sm text-text-secondary whitespace-pre-line line-clamp-4 sm:line-clamp-none">
                          {report.activities}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-warning mb-1">Challenges</p>
                        <p className="text-xs sm:text-sm text-text-secondary whitespace-pre-line line-clamp-4 sm:line-clamp-none">
                          {report.challenges}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-info mb-1">Next Month Plan</p>
                        <p className="text-xs sm:text-sm text-text-secondary whitespace-pre-line line-clamp-4 sm:line-clamp-none">
                          {report.nextPlan}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="missing" className="mt-4">
          {missingUsers.length === 0 ? (
            <Card className="bg-success/5 border-success/20">
              <CardContent className="py-12 text-center">
                <Check className="mx-auto h-12 w-12 text-success" />
                <p className="mt-4 text-success font-medium">All reports submitted!</p>
                <p className="text-text-muted">All staff members have submitted their monthly report.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-text-muted mb-4">
                Reports are due by the 30th of each month (28th for February). The following staff members have not submitted their report for {currentPeriod.label}.
              </p>
              {missingUsers.map((user) => (
                <Card key={user.id} className="bg-danger/5 border-danger/20">
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-danger/10">
                        <AlertCircle className="h-5 w-5 text-danger" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">{user.name}</p>
                        <p className="text-sm text-text-muted">{user.department}</p>
                      </div>
                    </div>
                    {user.daysOverdue > 0 && (
                      <Badge variant="danger">{user.daysOverdue} days overdue</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Report Dialog - Only for STAFF */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submit Monthly Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Report Month</Label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((opt) => (
                    <SelectItem key={`${opt.month}-${opt.year}`} value={`${opt.month}-${opt.year}`}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Activities Completed</Label>
              <Textarea
                placeholder="What did you accomplish this month?"
                className="min-h-[80px] sm:min-h-[100px]"
                value={formData.activities}
                onChange={(e) => setFormData({ ...formData, activities: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Challenges Faced</Label>
              <Textarea
                placeholder="What challenges did you encounter?"
                className="min-h-[60px] sm:min-h-[80px]"
                value={formData.challenges}
                onChange={(e) => setFormData({ ...formData, challenges: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Next Month Plan</Label>
              <Textarea
                placeholder="What do you plan to do next month?"
                className="min-h-[60px] sm:min-h-[80px]"
                value={formData.nextPlan}
                onChange={(e) => setFormData({ ...formData, nextPlan: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleSubmitReport} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? 'Submitting...' : 'Submit Report'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
