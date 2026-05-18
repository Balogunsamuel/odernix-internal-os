import { useEffect, useState } from 'react';
import { Plus, Filter, AlertTriangle, Clock, Trash2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import api, { getErrorMessage } from '@/lib/api';
import { formatDate, cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth';
import type { ActionItem, ActionStatus, Priority } from '@odernix/shared';

const COLUMNS: { status: ActionStatus; label: string; color: string }[] = [
  { status: 'OPEN', label: 'Open', color: 'info' },
  { status: 'IN_PROGRESS', label: 'In Progress', color: 'warning' },
  { status: 'DONE', label: 'Done', color: 'success' },
];

export function ActionItemsPage() {
  const { hasRole } = useAuthStore();
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<string>('all');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    ownerName: '',
    deadline: '',
    priority: 'MEDIUM' as Priority,
    meetingRef: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchItems = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedPriority !== 'all') params.append('priority', selectedPriority);
      const response = await api.get(`/actions?${params}`);
      setItems(response.data.data);
    } catch (error) {
      console.error('Failed to fetch action items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [selectedPriority]);

  const handleCreateItem = async () => {
    if (!formData.title || !formData.ownerName) {
      toast({ title: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/actions', {
        ...formData,
        deadline: formData.deadline || null,
      });
      toast({ title: 'Action item created', variant: 'success' });
      setShowCreateDialog(false);
      setFormData({
        title: '',
        description: '',
        ownerName: '',
        deadline: '',
        priority: 'MEDIUM',
        meetingRef: '',
      });
      fetchItems();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (itemId: string, status: ActionStatus) => {
    try {
      await api.patch(`/actions/${itemId}`, { status });
      toast({ title: 'Status updated', variant: 'success' });
      fetchItems();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Delete this action item?')) return;

    try {
      await api.delete(`/actions/${itemId}`);
      toast({ title: 'Item deleted', variant: 'success' });
      fetchItems();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const priorityVariant = (priority: Priority) => {
    switch (priority) {
      case 'LOW': return 'secondary';
      case 'MEDIUM': return 'info';
      case 'HIGH': return 'warning';
      case 'CRITICAL': return 'danger';
      default: return 'secondary';
    }
  };

  const getColumnItems = (status: ActionStatus) => {
    return items.filter((item) => item.status === status || (status === 'OPEN' && item.status === 'OVERDUE'));
  };

  const overdueCount = items.filter((i) => i.status === 'OVERDUE').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Action Items</h1>
          <p className="text-sm sm:text-base text-text-muted">Track and manage tasks from meetings</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add Action
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 sm:gap-4">
        <Select value={selectedPriority} onValueChange={setSelectedPriority}>
          <SelectTrigger className="w-full sm:w-40">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="CRITICAL">Critical</SelectItem>
          </SelectContent>
        </Select>
        {overdueCount > 0 && (
          <Badge variant="danger" className="h-9 sm:h-10 px-3 flex items-center gap-1 text-xs sm:text-sm">
            <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4" />
            {overdueCount} Overdue
          </Badge>
        )}
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {COLUMNS.map((column) => (
            <div key={column.status} className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between bg-background-surface p-2 sm:p-0 sm:bg-transparent rounded-lg sm:rounded-none">
                <h3 className="font-medium text-sm sm:text-base text-text-primary">{column.label}</h3>
                <Badge variant={column.color as 'info' | 'warning' | 'success'} className="text-xs">
                  {getColumnItems(column.status).length}
                </Badge>
              </div>
              <div className="space-y-2 sm:space-y-3 min-h-[100px] sm:min-h-[200px]">
                {getColumnItems(column.status).map((item) => (
                  <Card
                    key={item.id}
                    className={cn(
                      'cursor-pointer hover:border-border-hover transition-colors',
                      item.status === 'OVERDUE' && 'border-danger'
                    )}
                  >
                    <CardContent className="pt-3 sm:pt-4 px-3 sm:px-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-1">
                            <Badge variant={priorityVariant(item.priority)} className="text-[10px] sm:text-xs">
                              {item.priority}
                            </Badge>
                            {item.status === 'OVERDUE' && (
                              <Badge variant="danger" className="text-[10px] sm:text-xs">
                                OVERDUE
                              </Badge>
                            )}
                          </div>
                          <h4 className="font-medium text-sm sm:text-base text-text-primary line-clamp-2">{item.title}</h4>
                          {item.description && (
                            <p className="text-xs sm:text-sm text-text-muted mt-1 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2 text-[10px] sm:text-xs text-text-muted">
                            <span>{item.ownerName}</span>
                            {item.deadline && (
                              <span className={cn(
                                'flex items-center gap-1',
                                item.status === 'OVERDUE' && 'text-danger'
                              )}>
                                <Clock className="h-3 w-3" />
                                {formatDate(item.deadline)}
                              </span>
                            )}
                          </div>
                          {item.meetingRef && (
                            <p className="text-[10px] sm:text-xs text-text-muted mt-1 truncate">
                              From: {item.meetingRef}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 sm:gap-2 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-border">
                        {column.status !== 'OPEN' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 sm:h-7 text-[10px] sm:text-xs px-2"
                            onClick={() => handleUpdateStatus(item.id, 'OPEN')}
                          >
                            Open
                          </Button>
                        )}
                        {column.status !== 'IN_PROGRESS' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 sm:h-7 text-[10px] sm:text-xs px-2"
                            onClick={() => handleUpdateStatus(item.id, 'IN_PROGRESS')}
                          >
                            In Progress
                          </Button>
                        )}
                        {column.status !== 'DONE' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 sm:h-7 text-[10px] sm:text-xs text-success px-2"
                            onClick={() => handleUpdateStatus(item.id, 'DONE')}
                          >
                            Done
                          </Button>
                        )}
                        {hasRole(['ADMIN', 'MD']) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 sm:h-7 ml-auto text-danger px-2"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {getColumnItems(column.status).length === 0 && (
                  <div className="flex flex-col items-center justify-center h-20 sm:h-32 rounded-lg border border-dashed border-border text-text-muted text-xs sm:text-sm">
                    {column.status === 'DONE' ? (
                      <>
                        <Check className="h-4 w-4 mb-1 text-success" />
                        <span className="text-success">All clear!</span>
                      </>
                    ) : column.status === 'OPEN' ? (
                      <>
                        <span>No open tasks</span>
                        <span className="text-[10px] opacity-70">Add one to get started</span>
                      </>
                    ) : (
                      <span>No items</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Action Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Action Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Action item title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Details about this action item..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Owner Name *</Label>
                <Input
                  placeholder="Who is responsible"
                  value={formData.ownerName}
                  onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(v) => setFormData({ ...formData, priority: v as Priority })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Meeting Reference</Label>
                <Input
                  placeholder="e.g., May Operations Meeting"
                  value={formData.meetingRef}
                  onChange={(e) => setFormData({ ...formData, meetingRef: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleCreateItem} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
