import type { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: ReactNode;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
}

const variantStyles = {
  default: 'text-text-primary',
  accent: 'text-accent',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
};

const iconContainerStyles = {
  default: 'bg-accent/16 text-accent ring-1 ring-accent/20',
  accent: 'bg-accent/16 text-accent ring-1 ring-accent/20',
  success: 'bg-success/12 text-success ring-1 ring-success/20',
  warning: 'bg-warning/12 text-warning ring-1 ring-warning/20',
  danger: 'bg-danger/12 text-danger ring-1 ring-danger/20',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
}: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-text-muted">{title}</p>
          <p className={cn('mt-1 font-mono text-2xl font-semibold', variantStyles[variant])}>
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-text-muted">{subtitle}</p>
          )}
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              <span
                className={cn(
                  'text-xs font-medium',
                  trend.isPositive ? 'text-success' : 'text-danger'
                )}
              >
                {trend.isPositive ? '+' : ''}
                {trend.value}%
              </span>
              <span className="text-xs text-text-muted">vs last week</span>
            </div>
          )}
        </div>
        <div className={cn('rounded-lg p-2', iconContainerStyles[variant])}>
          <Icon className={cn('h-5 w-5', variantStyles[variant === 'default' ? 'accent' : variant])} />
        </div>
      </div>
    </div>
  );
}
