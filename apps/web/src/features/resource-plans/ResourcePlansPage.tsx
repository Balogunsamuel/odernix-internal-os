import { useEffect, useState } from 'react';
import { Plus, FolderKanban, Check, X, Filter, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LoadingPage } from '@/components/shared/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { CreatePlanDialog, ViewPlanDialog } from './components';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth';
import type { ResourcePlan } from '@odernix/shared';

const statusBadgeVariant = (status: string): 'warning' | 'success' | 'danger' | 'info' | 'secondary' => {
  switch (status) {
    case 'PENDING': return 'warning';
    case 'APPROVED': return 'success';
    case 'REJECTED': return 'danger';
    case 'COMPLETED': return 'info';
    default: return 'secondary';
  }
};

export function ResourcePlansPage() {
  const { hasRole } = useAuthStore();
  const [plans, setPlans] = useState<ResourcePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ResourcePlan | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const fetchPlans = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'all') params.append('status', selectedStatus);
      const response = await api.get(`/plans?${params}`);
      setPlans(response.data.data);
    } catch {
      console.error('Failed to fetch plans');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, [selectedStatus]);

  const handleApprove = async (planId: string) => {
    try {
      await api.patch(`/plans/${planId}/approve`);
      toast({ title: 'Plan approved', variant: 'success' });
      fetchPlans();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const handleReject = async (planId: string) => {
    try {
      await api.patch(`/plans/${planId}/reject`);
      toast({ title: 'Plan rejected', variant: 'success' });
      fetchPlans();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const pendingCount = plans.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Resource Plans</h1>
          <p className="text-sm sm:text-base text-text-muted">Plan and estimate resources for activities</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Create Plan
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 sm:gap-4">
        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-full sm:w-40">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">
              Pending {pendingCount > 0 && `(${pendingCount})`}
            </SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Plans List */}
      {loading ? (
        <LoadingPage />
      ) : plans.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No resource plans yet"
          description="Plan and estimate resources for your construction activities. Create your first plan to get started."
          action={
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create First Plan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {plans.map((plan) => (
            <Card key={plan.id}>
              <CardContent className="pt-3 sm:pt-4 px-3 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="hidden sm:flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10 flex-shrink-0">
                      <FolderKanban className="h-6 w-6 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-sm sm:text-base text-text-primary">{plan.activityName}</h3>
                        <Badge variant={statusBadgeVariant(plan.status)} className="text-xs">
                          {plan.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-1 text-xs sm:text-sm text-text-muted">
                        <span>{plan.site}</span>
                        <span>{formatDate(plan.plannedDate)}</span>
                        <span className="hidden sm:inline">by {plan.user?.name}</span>
                      </div>
                      <div className="mt-2 text-base sm:text-lg font-mono font-semibold text-accent">
                        {formatCurrency(Number(plan.estimatedCost))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 justify-end sm:justify-start flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0 sm:h-9 sm:w-9"
                      onClick={() => {
                        setSelectedPlan(plan);
                        setShowViewDialog(true);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {hasRole(['ADMIN', 'MD']) && plan.status === 'PENDING' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0 sm:h-9 sm:w-9 text-success hover:text-success"
                          onClick={() => handleApprove(plan.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0 sm:h-9 sm:w-9 text-danger hover:text-danger"
                          onClick={() => handleReject(plan.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogs */}
      <CreatePlanDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={fetchPlans}
      />

      <ViewPlanDialog
        plan={selectedPlan}
        open={showViewDialog}
        onOpenChange={setShowViewDialog}
      />
    </div>
  );
}
