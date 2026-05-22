import React from 'react';
import { Badge, BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface AppBadgeProps extends BadgeProps {
  label?: string;
}

export const AppBadge: React.FC<AppBadgeProps> = ({ label, children, className, ...props }) => {
  return (
    <Badge className={cn(className)} {...props}>
      {label || children}
    </Badge>
  );
};
