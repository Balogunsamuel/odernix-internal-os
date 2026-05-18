import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { ResourcePlan } from '@odernix/shared';

interface ViewPlanDialogProps {
  plan: ResourcePlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusBadgeVariant = (status: string) => {
  switch (status) {
    case 'PENDING': return 'warning';
    case 'APPROVED': return 'success';
    case 'REJECTED': return 'danger';
    case 'COMPLETED': return 'info';
    default: return 'secondary';
  }
};

export function ViewPlanDialog({ plan, open, onOpenChange }: ViewPlanDialogProps) {
  if (!plan) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{plan.activityName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex items-center gap-4 text-sm">
            <Badge variant={statusBadgeVariant(plan.status) as 'warning' | 'success' | 'danger' | 'info' | 'secondary'}>
              {plan.status}
            </Badge>
            <span className="text-text-muted">{plan.site}</span>
            <span className="text-text-muted">{formatDate(plan.plannedDate)}</span>
            <span className="text-text-muted">by {plan.user?.name}</span>
          </div>

          {/* Materials */}
          {plan.materials.length > 0 && (
            <div>
              <h4 className="font-medium text-accent mb-2">Materials</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2">Item</th>
                    <th className="text-right py-2">Qty</th>
                    <th className="text-right py-2">Unit Cost</th>
                    <th className="text-right py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.materials.map((m) => (
                    <tr key={m.id} className="border-b border-border">
                      <td className="py-2">{m.name}</td>
                      <td className="py-2 text-right font-mono">{m.quantity} {m.unit}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(Number(m.unitCost))}</td>
                      <td className="py-2 text-right font-mono text-accent">{formatCurrency(Number(m.totalCost))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Labour */}
          {plan.labour.length > 0 && (
            <div>
              <h4 className="font-medium text-info mb-2">Labour</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2">Role</th>
                    <th className="text-right py-2">Count</th>
                    <th className="text-right py-2">Daily Rate</th>
                    <th className="text-right py-2">Days</th>
                    <th className="text-right py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.labour.map((l) => (
                    <tr key={l.id} className="border-b border-border">
                      <td className="py-2">{l.role}</td>
                      <td className="py-2 text-right font-mono">{l.count}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(Number(l.dailyRate))}</td>
                      <td className="py-2 text-right font-mono">{l.days}</td>
                      <td className="py-2 text-right font-mono text-accent">{formatCurrency(Number(l.totalCost))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Equipment */}
          {plan.equipment.length > 0 && (
            <div>
              <h4 className="font-medium text-warning mb-2">Equipment</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2">Equipment</th>
                    <th className="text-right py-2">Count</th>
                    <th className="text-right py-2">Daily Cost</th>
                    <th className="text-right py-2">Days</th>
                    <th className="text-right py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.equipment.map((e) => (
                    <tr key={e.id} className="border-b border-border">
                      <td className="py-2">{e.name}</td>
                      <td className="py-2 text-right font-mono">{e.count}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(Number(e.dailyCost))}</td>
                      <td className="py-2 text-right font-mono">{e.days}</td>
                      <td className="py-2 text-right font-mono text-accent">{formatCurrency(Number(e.totalCost))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Total */}
          <div className="p-4 rounded-lg bg-background-elevated flex justify-between items-center">
            <span className="font-medium text-text-primary">Total Estimated Cost</span>
            <span className="font-mono font-bold text-accent text-xl">
              {formatCurrency(Number(plan.estimatedCost))}
            </span>
          </div>

          {/* Risk Notes */}
          {plan.riskNotes && (
            <div className="p-4 rounded-lg bg-warning/10 border border-warning/20">
              <h4 className="font-medium text-warning mb-2">Risk Notes</h4>
              <p className="text-sm text-text-secondary">{plan.riskNotes}</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
