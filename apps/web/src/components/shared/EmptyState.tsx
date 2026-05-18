import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  variant?: 'default' | 'success';
}

const variantStyles = {
  default: {
    iconBg: 'bg-accent/10',
    icon: 'text-accent',
  },
  success: {
    iconBg: 'bg-success/10',
    icon: 'text-success',
  },
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  variant = 'default',
}: EmptyStateProps) {
  const styles = variantStyles[variant];

  return (
    <div className={cn('flex flex-col items-center justify-center py-12 px-4 text-center animate-fade-up', className)}>
      {Icon && (
        <div className={cn('w-16 h-16 rounded-full flex items-center justify-center mb-4', styles.iconBg)}>
          <Icon className={cn('h-8 w-8', styles.icon)} />
        </div>
      )}
      <h3 className="text-lg font-medium text-text-primary">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-text-muted max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
