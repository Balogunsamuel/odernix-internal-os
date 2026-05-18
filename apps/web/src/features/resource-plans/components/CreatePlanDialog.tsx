import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { ResourceFormTabs } from './ResourceFormTabs';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { CreateMaterialInput, CreateLabourInput, CreateEquipmentInput } from '@odernix/shared';

const SITES = ['Bastion', 'Bastion 2', 'Office', 'Terrazza', 'Other'];

interface CreatePlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface FormData {
  activityName: string;
  site: string;
  plannedDate: string;
  riskNotes: string;
}

export function CreatePlanDialog({ open, onOpenChange, onSuccess }: CreatePlanDialogProps) {
  const [formData, setFormData] = useState<FormData>({
    activityName: '',
    site: '',
    plannedDate: new Date().toISOString().split('T')[0],
    riskNotes: '',
  });
  const [materials, setMaterials] = useState<CreateMaterialInput[]>([]);
  const [labour, setLabour] = useState<CreateLabourInput[]>([]);
  const [equipment, setEquipment] = useState<CreateEquipmentInput[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const materialsCost = materials.reduce((sum, m) => sum + m.quantity * m.unitCost, 0);
  const labourCost = labour.reduce((sum, l) => sum + l.count * l.dailyRate * l.days, 0);
  const equipmentCost = equipment.reduce((sum, e) => sum + e.count * e.dailyCost * e.days, 0);
  const totalCost = materialsCost + labourCost + equipmentCost;

  const resetForm = () => {
    setFormData({
      activityName: '',
      site: '',
      plannedDate: new Date().toISOString().split('T')[0],
      riskNotes: '',
    });
    setMaterials([]);
    setLabour([]);
    setEquipment([]);
  };

  const handleSubmit = async () => {
    if (!formData.activityName || !formData.site || materials.length === 0) {
      toast({ title: 'Please fill required fields and add at least one material', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/plans', {
        ...formData,
        materials,
        labour,
        equipment,
      });
      toast({ title: 'Resource plan created', variant: 'success' });
      onOpenChange(false);
      resetForm();
      onSuccess();
    } catch (error) {
      toast({ title: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    resetForm();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Resource Plan</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 sm:space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Activity Name</Label>
              <Input
                placeholder="e.g., Foundation Work Phase 2"
                value={formData.activityName}
                onChange={(e) => setFormData({ ...formData, activityName: e.target.value })}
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
            <div className="space-y-2">
              <Label>Planned Date</Label>
              <Input
                type="date"
                value={formData.plannedDate}
                onChange={(e) => setFormData({ ...formData, plannedDate: e.target.value })}
              />
            </div>
          </div>

          <ResourceFormTabs
            materials={materials}
            labour={labour}
            equipment={equipment}
            onMaterialsChange={setMaterials}
            onLabourChange={setLabour}
            onEquipmentChange={setEquipment}
          />

          {/* Totals */}
          <div className="p-3 sm:p-4 rounded-lg bg-background-elevated space-y-2">
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-text-muted">Materials:</span>
              <span className="font-mono text-text-primary">{formatCurrency(materialsCost)}</span>
            </div>
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-text-muted">Labour:</span>
              <span className="font-mono text-text-primary">{formatCurrency(labourCost)}</span>
            </div>
            <div className="flex justify-between text-xs sm:text-sm">
              <span className="text-text-muted">Equipment:</span>
              <span className="font-mono text-text-primary">{formatCurrency(equipmentCost)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between">
              <span className="font-medium text-sm sm:text-base text-text-primary">Total Estimated Cost:</span>
              <span className="font-mono font-bold text-accent text-base sm:text-lg">{formatCurrency(totalCost)}</span>
            </div>
          </div>

          {/* Risk Notes */}
          <div className="space-y-2">
            <Label>Risk Notes (optional)</Label>
            <Textarea
              placeholder="Any risks or considerations..."
              value={formData.riskNotes}
              onChange={(e) => setFormData({ ...formData, riskNotes: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting} className="w-full sm:w-auto">
            {submitting ? 'Creating...' : 'Create Plan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
