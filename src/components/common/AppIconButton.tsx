import React from 'react';
import { cn } from '@/lib/utils';

type AppIconButtonVariant = 'view' | 'edit' | 'more' | 'delete' | 'disable' | 'success';

const variantClassMap: Record<AppIconButtonVariant, string> = {
  view: 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/20',
  edit: 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/20',
  more: 'bg-muted text-foreground border-border hover:bg-muted/80',
  delete: 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/60',
  disable: 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/60',
  success: 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60',
};

export interface AppIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  variant?: AppIconButtonVariant;
}

export const AppIconButton = React.forwardRef<HTMLButtonElement, AppIconButtonProps>(
  ({ icon, variant = 'view', className, type, disabled, ...props }, ref) => (
    <button
      ref={ref}
      type={type || 'button'}
      disabled={disabled}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClassMap[variant],
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  ),
);

AppIconButton.displayName = 'AppIconButton';

