import React from 'react';
import { cn } from '@/lib/utils';

type AppIconButtonVariant = 'view' | 'edit' | 'more' | 'delete' | 'disable' | 'success';

const variantClassMap: Record<AppIconButtonVariant, string> = {
  view: 'bg-[#EAF4FF] text-[#0068FF] border-[#B8D7FF] hover:bg-[#D8E8FF]',
  edit: 'bg-[#EAF4FF] text-[#0068FF] border-[#B8D7FF] hover:bg-[#D8E8FF]',
  more: 'bg-[#F8FBFF] text-[#0068FF] border-[#D8E8FF] hover:bg-[#EAF4FF]',
  delete: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] hover:bg-[#FEE2E2]',
  disable: 'bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA] hover:bg-[#FFEDD5]',
  success: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0] hover:bg-[#BBF7D0]',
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
        'focus-visible:ring-2 focus-visible:ring-[#0068FF] focus-visible:ring-offset-1',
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

