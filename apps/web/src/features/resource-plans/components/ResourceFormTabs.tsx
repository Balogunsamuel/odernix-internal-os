import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCurrency } from '@/lib/utils';
import type { CreateMaterialInput, CreateLabourInput, CreateEquipmentInput } from '@odernix/shared';

const UNITS = ['bags', 'pieces', 'kg', 'tons', 'liters', 'cubic meters', 'trips', 'bundles', 'rolls'];

interface ResourceFormTabsProps {
  materials: CreateMaterialInput[];
  labour: CreateLabourInput[];
  equipment: CreateEquipmentInput[];
  onMaterialsChange: (materials: CreateMaterialInput[]) => void;
  onLabourChange: (labour: CreateLabourInput[]) => void;
  onEquipmentChange: (equipment: CreateEquipmentInput[]) => void;
}

export function ResourceFormTabs({
  materials,
  labour,
  equipment,
  onMaterialsChange,
  onLabourChange,
  onEquipmentChange,
}: ResourceFormTabsProps) {
  const addMaterial = () => {
    onMaterialsChange([...materials, { name: '', quantity: 0, unit: 'bags', unitCost: 0 }]);
  };

  const addLabour = () => {
    onLabourChange([...labour, { role: '', count: 1, dailyRate: 0, days: 1 }]);
  };

  const addEquipment = () => {
    onEquipmentChange([...equipment, { name: '', count: 1, dailyCost: 0, days: 1 }]);
  };

  const updateMaterial = (index: number, field: keyof CreateMaterialInput, value: string | number) => {
    const newMats = [...materials];
    (newMats[index] as Record<string, unknown>)[field] = value;
    onMaterialsChange(newMats);
  };

  const updateLabour = (index: number, field: keyof CreateLabourInput, value: string | number) => {
    const newLab = [...labour];
    (newLab[index] as Record<string, unknown>)[field] = value;
    onLabourChange(newLab);
  };

  const updateEquipment = (index: number, field: keyof CreateEquipmentInput, value: string | number) => {
    const newEq = [...equipment];
    (newEq[index] as Record<string, unknown>)[field] = value;
    onEquipmentChange(newEq);
  };

  return (
    <Tabs defaultValue="materials">
      <TabsList>
        <TabsTrigger value="materials">Materials *</TabsTrigger>
        <TabsTrigger value="labour">Labour</TabsTrigger>
        <TabsTrigger value="equipment">Equipment</TabsTrigger>
      </TabsList>

      {/* Materials Tab */}
      <TabsContent value="materials" className="mt-4">
        <div className="space-y-3">
          {materials.map((mat, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-4">
                <Label className="text-xs">Name</Label>
                <Input
                  placeholder="Material name"
                  value={mat.name}
                  onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Qty</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={mat.quantity || ''}
                  onChange={(e) => updateMaterial(idx, 'quantity', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Unit</Label>
                <Select
                  value={mat.unit}
                  onValueChange={(v) => updateMaterial(idx, 'unit', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>{u}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Unit Cost (₦)</Label>
                <Input
                  type="number"
                  min="0"
                  value={mat.unitCost || ''}
                  onChange={(e) => updateMaterial(idx, 'unitCost', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-1 text-right font-mono text-sm text-accent">
                {formatCurrency(mat.quantity * mat.unitCost)}
              </div>
              <div className="col-span-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-danger"
                  onClick={() => onMaterialsChange(materials.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" onClick={addMaterial} className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Add Material
          </Button>
        </div>
      </TabsContent>

      {/* Labour Tab */}
      <TabsContent value="labour" className="mt-4">
        <div className="space-y-3">
          {labour.map((lab, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-3">
                <Label className="text-xs">Role</Label>
                <Input
                  placeholder="e.g., Mason"
                  value={lab.role}
                  onChange={(e) => updateLabour(idx, 'role', e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Count</Label>
                <Input
                  type="number"
                  min="1"
                  value={lab.count || ''}
                  onChange={(e) => updateLabour(idx, 'count', parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Daily Rate (₦)</Label>
                <Input
                  type="number"
                  min="0"
                  value={lab.dailyRate || ''}
                  onChange={(e) => updateLabour(idx, 'dailyRate', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Days</Label>
                <Input
                  type="number"
                  min="1"
                  value={lab.days || ''}
                  onChange={(e) => updateLabour(idx, 'days', parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="col-span-2 text-right font-mono text-sm text-accent">
                {formatCurrency(lab.count * lab.dailyRate * lab.days)}
              </div>
              <div className="col-span-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-danger"
                  onClick={() => onLabourChange(labour.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" onClick={addLabour} className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Add Labour
          </Button>
        </div>
      </TabsContent>

      {/* Equipment Tab */}
      <TabsContent value="equipment" className="mt-4">
        <div className="space-y-3">
          {equipment.map((eq, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-3">
                <Label className="text-xs">Equipment</Label>
                <Input
                  placeholder="e.g., Concrete Mixer"
                  value={eq.name}
                  onChange={(e) => updateEquipment(idx, 'name', e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Count</Label>
                <Input
                  type="number"
                  min="1"
                  value={eq.count || ''}
                  onChange={(e) => updateEquipment(idx, 'count', parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Daily Cost (₦)</Label>
                <Input
                  type="number"
                  min="0"
                  value={eq.dailyCost || ''}
                  onChange={(e) => updateEquipment(idx, 'dailyCost', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Days</Label>
                <Input
                  type="number"
                  min="1"
                  value={eq.days || ''}
                  onChange={(e) => updateEquipment(idx, 'days', parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="col-span-2 text-right font-mono text-sm text-accent">
                {formatCurrency(eq.count * eq.dailyCost * eq.days)}
              </div>
              <div className="col-span-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-danger"
                  onClick={() => onEquipmentChange(equipment.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" onClick={addEquipment} className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Add Equipment
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  );
}
