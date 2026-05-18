// Date utilities
export function getWeekLabel(date: Date = new Date()): string {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `Week ${weekNumber}`;
}

export function getWeekBounds(date: Date = new Date()): { start: Date; end: Date } {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday

  const start = new Date(d.setDate(diff));
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function getDaysOverdue(deadline: Date): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(deadline);
  deadlineDate.setHours(0, 0, 0, 0);

  const diff = now.getTime() - deadlineDate.getTime();
  return Math.floor(diff / (24 * 60 * 60 * 1000));
}

export function isOverdue(deadline: Date | string): boolean {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  return deadlineDate < now;
}

// Calculate cost per block
export function calculateCostPerBlock(
  labourCost: number,
  otherCosts: number,
  blocksProduced: number
): number {
  if (blocksProduced === 0) return 0;
  return (labourCost + otherCosts) / blocksProduced;
}

// Calculate total resource plan cost
export function calculatePlanTotal(
  materials: Array<{ quantity: number; unitCost: number }>,
  labour: Array<{ count: number; dailyRate: number; days: number }>,
  equipment: Array<{ count: number; dailyCost: number; days: number }>
): number {
  const materialsCost = materials.reduce(
    (sum, m) => sum + m.quantity * m.unitCost,
    0
  );
  const labourCost = labour.reduce(
    (sum, l) => sum + l.count * l.dailyRate * l.days,
    0
  );
  const equipmentCost = equipment.reduce(
    (sum, e) => sum + e.count * e.dailyCost * e.days,
    0
  );

  return materialsCost + labourCost + equipmentCost;
}
