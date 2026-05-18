import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-accent/25 text-accent dark:bg-accent/20',
        success: 'bg-success/25 text-success dark:bg-success/20',
        danger: 'bg-danger/25 text-danger dark:bg-danger/20',
        warning: 'bg-warning/25 text-warning dark:bg-warning/20',
        info: 'bg-info/25 text-info dark:bg-info/20',
        secondary: 'bg-background-elevated text-text-secondary',
        outline: 'border border-border text-text-secondary',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
