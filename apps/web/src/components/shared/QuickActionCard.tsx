import { LucideIcon, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface QuickActionCardProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  href: string;
  variant?: 'default' | 'warning' | 'info' | 'success';
}

const variantStyles = {
  default: {
    container: 'bg-background-surface hover:border-accent/40',
    icon: 'bg-accent/10 text-accent',
  },
  warning: {
    container: 'bg-warning/5 border-warning/20 hover:border-warning/40',
    icon: 'bg-warning/15 text-warning',
  },
  info: {
    container: 'bg-info/5 border-info/20 hover:border-info/40',
    icon: 'bg-info/15 text-info',
  },
  success: {
    container: 'bg-success/5 border-success/20 hover:border-success/40',
    icon: 'bg-success/15 text-success',
  },
};

export function QuickActionCard({
  icon: Icon,
  label,
  description,
  href,
  variant = 'default',
}: QuickActionCardProps) {
  const styles = variantStyles[variant];

  return (
    <Link
      to={href}
      className={cn(
        'group flex items-center gap-3 p-3 rounded-lg border border-border',
        'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
        styles.container
      )}
    >
      <div className={cn('rounded-lg p-2 transition-transform group-hover:scale-105', styles.icon)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{label}</p>
        {description && (
          <p className="text-xs text-text-muted truncate">{description}</p>
        )}
      </div>
      <ArrowRight className="h-4 w-4 text-text-muted opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
    </Link>
  );
}
