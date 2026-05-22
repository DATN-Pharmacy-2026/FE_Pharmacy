import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from '@/lib/utils';

export interface AppCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  noPadding?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  title,
  description,
  actions,
  footer,
  children,
  className,
  noPadding,
  ...props
}) => {
  return (
    <Card className={cn("rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900", className)} {...props}>
      {(title || description || actions) && (
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="space-y-1">
            {title && <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</CardTitle>}
            {description && <CardDescription className="text-slate-500 dark:text-slate-400">{description}</CardDescription>}
          </div>
          {actions && <div className="flex items-center space-x-2">{actions}</div>}
        </CardHeader>
      )}
      <CardContent className={cn(noPadding ? "p-0" : "pt-1 pb-5 px-5")}>
        {children}
      </CardContent>
      {footer && <CardFooter className="border-t border-slate-200 px-5 py-4 dark:border-slate-800">{footer}</CardFooter>}
    </Card>
  );
};
