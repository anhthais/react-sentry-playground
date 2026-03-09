/* eslint-disable react-refresh/only-export-components -- shadcn pattern: intentionally co-exports component + variants constant */
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-medium leading-none transition-[background-color,color,border-color]',
  {
    variants: {
      variant: {
        default: 'border-primary/20 bg-primary/10 text-primary',
        secondary: 'border-secondary/30 bg-secondary/60 text-secondary-foreground',
        destructive: 'border-destructive/25 bg-destructive/10 text-destructive',
        outline: 'border-border text-foreground',
        sentry: 'border-sentry/25 bg-sentry/10 text-sentry',
        success: 'border-green-500/25 bg-green-500/10 text-green-700 dark:text-green-400',
        warning: 'border-amber-500/25 bg-amber-500/10 text-amber-900 dark:text-amber-300',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
