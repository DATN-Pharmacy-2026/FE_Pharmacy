import React from 'react';
import { cn } from '@/lib/utils';

export interface RowActionsProps extends React.HTMLAttributes<HTMLDivElement> {}

export const RowActions: React.FC<RowActionsProps> = ({ className, children, ...props }) => {
  return (
    <div className={cn('flex justify-end gap-2', className)} {...props}>
      {children}
    </div>
  );
};

