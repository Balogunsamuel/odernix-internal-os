import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, MapPin, Calendar, Users, ChevronDown, ChevronUp, Trash2, Image } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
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
import { formatDate } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { SiteLog } from '@odernix/shared';

const SITES = ['Bastion', 'Bastion 2', 'Terrazza', 'Office', 'Other'];

export function SiteLogsPage() {
  const [logs, setLogs] = useState<SiteLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [selectedSite, setSelectedSite] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    site: '',
    activity: '',
    labourCount: 0,
    materialsUsed: '',
    issues: '',
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSite !== 'all') params.append('site', selectedSite);
      const response = await api.get(`/logs?${params}`);
      setLogs(response.data.data);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [selectedSite]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const remaining = 5 - photos.length;
    const newFiles = acceptedFiles.slice(0, remaining);
    setPhotos((prev) => [...prev, ...newFiles]);
  }, [photos.length]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'] },
    maxFiles: 5,
  });

  const handleSubmitLog = async () => {
    if (!formData.site || !formData.activity) {
      toast({ title: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const formDataObj = new FormData();
      formDataObj.append('date', formData.date);
      formDataObj.append('site', formData.site);
      formDataObj.append('activity', formData.activity);
      formDataObj.append('labourCount', formData.labourCount.toString());
      if (formData.materialsUsed) formDataObj.append('materialsUsed', formData.materialsUsed);
      if (formData.issues) formDataObj.append('issues', formData.issues);
      photos.forEach((photo) => formDataObj.append('photos', photo));

      await api.post('/logs', formDataObj, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast({ title: 'Site log created', variant: 'success' });
      setShowCreateDialog(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        site: '',
        activity: '',
        labourCount: 0,
        materialsUsed: '',
        issues: '',
      });
      setPhotos([]);
      fetchLogs();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!confirm('Are you sure you want to delete this log?')) return;

    try {
      await api.delete(`/logs/${logId}`);
      toast({ title: 'Log deleted', variant: 'success' });
      fetchLogs();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const filteredLogs = logs.filter((log) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        log.activity.toLowerCase().includes(query) ||
        log.site.toLowerCase().includes(query) ||
        log.user?.name.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const siteColorMap: Record<string, string> = {
    'Bastion': 'info',
    'Bastion 2': 'success',
    'Terrazza': 'warning',
    'Office': 'warning',
    'Other': 'secondary',
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">Daily Site Logs</h1>
          <p className="text-sm sm:text-base text-text-muted">Track daily site activities and progress</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add Log
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <Input
            placeholder="Search logs..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={selectedSite} onValueChange={setSelectedSite}>
          <SelectTrigger className="w-full sm:w-40">
            <MapPin className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Site" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sites</SelectItem>
            {SITES.map((site) => (
              <SelectItem key={site} value={site}>{site}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Logs List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-fade-up">
          <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-4">
            <MapPin className="h-8 w-8 text-accent" />
          </div>
          <h3 className="text-lg font-medium text-text-primary">No site activity logged yet</h3>
          <p className="mt-2 text-sm text-text-muted max-w-sm">
            Start tracking your daily construction progress by adding your first site log.
          </p>
          <Button onClick={() => setShowCreateDialog(true)} className="mt-4">
            <Plus className="mr-2 h-4 w-4" />
            Add First Log
          </Button>
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {filteredLogs.map((log) => (
            <Card key={log.id}>
              <CardContent className="pt-3 sm:pt-4 px-3 sm:px-6">
                <div
                  className="flex flex-col sm:flex-row sm:items-start sm:justify-between cursor-pointer gap-3"
                  onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="hidden sm:flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10 flex-shrink-0">
                      <MapPin className="h-6 w-6 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <Badge variant={siteColorMap[log.site] as 'info' | 'success' | 'warning' | 'secondary' || 'secondary'} className="text-xs">
                          {log.site}
                        </Badge>
                        <span className="text-xs sm:text-sm text-text-muted flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(log.date)}
                        </span>
                        <span className="text-xs sm:text-sm text-text-muted flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {log.labourCount}
                        </span>
                      </div>
                      <p className="mt-1 text-sm sm:text-base text-text-primary line-clamp-2 sm:line-clamp-none">
                        {log.activity.length > 100 && expandedLog !== log.id
                          ? log.activity.substring(0, 100) + '...'
                          : log.activity}
                      </p>
                      <p className="text-xs text-text-muted mt-1">by {log.user?.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 justify-end sm:justify-start flex-shrink-0">
                    {log.photos.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        <Image className="h-3 w-3 mr-1" />
                        {log.photos.length}
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteLog(log.id);
                      }}
                      className="text-text-muted hover:text-danger h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    {expandedLog === log.id ? (
                      <ChevronUp className="h-5 w-5 text-text-muted" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-text-muted" />
                    )}
                  </div>
                </div>

                {/* Expanded Content */}
                {expandedLog === log.id && (
                  <div className="mt-4 pt-4 border-t border-border space-y-4">
                    {log.materialsUsed && (
                      <div>
                        <p className="text-sm font-medium text-accent mb-1">Materials Used</p>
                        <p className="text-sm text-text-secondary">{log.materialsUsed}</p>
                      </div>
                    )}
                    {log.issues && (
                      <div>
                        <p className="text-sm font-medium text-warning mb-1">Issues</p>
                        <p className="text-sm text-text-secondary">{log.issues}</p>
                      </div>
                    )}
                    {log.photos.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-info mb-2">Photos</p>
                        <div className="flex gap-2 flex-wrap">
                          {log.photos.map((photo, idx) => (
                            <img
                              key={idx}
                              src={`/uploads/${photo}`}
                              alt={`Site photo ${idx + 1}`}
                              className="h-20 w-20 object-cover rounded-lg border border-border"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Log Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Site Log</DialogTitle>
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
                <Label>Site</Label>
                <Select value={formData.site} onValueChange={(v) => setFormData({ ...formData, site: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select site" />
                  </SelectTrigger>
                  <SelectContent>
                    {SITES.map((site) => (
                      <SelectItem key={site} value={site}>{site}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Activity Description</Label>
              <Textarea
                placeholder="Describe the work done today..."
                className="min-h-[80px] sm:min-h-[100px]"
                value={formData.activity}
                onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Labour Count</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.labourCount}
                  onChange={(e) => setFormData({ ...formData, labourCount: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Materials Used</Label>
                <Input
                  placeholder="e.g., 10 bags cement, 2 trips sand"
                  value={formData.materialsUsed}
                  onChange={(e) => setFormData({ ...formData, materialsUsed: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Issues (if any)</Label>
              <Textarea
                placeholder="Any challenges or issues encountered..."
                value={formData.issues}
                onChange={(e) => setFormData({ ...formData, issues: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Photos (max 5)</Label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-4 sm:p-6 text-center cursor-pointer transition-colors
                  ${isDragActive ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50'}`}
              >
                <input {...getInputProps()} />
                <Image className="mx-auto h-6 w-6 sm:h-8 sm:w-8 text-text-muted mb-2" />
                <p className="text-xs sm:text-sm text-text-muted">
                  Drop photos here or click to upload
                </p>
              </div>
              {photos.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {photos.map((photo, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={URL.createObjectURL(photo)}
                        alt={`Preview ${idx + 1}`}
                        className="h-14 w-14 sm:h-16 sm:w-16 object-cover rounded border border-border"
                      />
                      <button
                        onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                        className="absolute -top-2 -right-2 bg-danger rounded-full p-1"
                      >
                        <Trash2 className="h-3 w-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
