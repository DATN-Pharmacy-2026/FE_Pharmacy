import React from 'react';
import { cn } from '@/lib/utils';

interface ActionIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: React.ReactNode;
  variant?: 'default' | 'primary' | 'danger' | 'success';
  loading?: boolean;
}

export const ActionIconButton: React.FC<ActionIconButtonProps> = ({
  label,
  icon,
  variant = 'default',
  loading = false,
  className,
  disabled,
  ...props
}) => {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md border bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'border-blue-200 text-blue-700 hover:bg-blue-50',
        variant === 'success' && 'border-emerald-200 text-emerald-700 hover:bg-emerald-50',
        variant === 'danger' && 'border-red-200 text-red-700 hover:bg-red-50',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : icon}
    </button>
  );
};
