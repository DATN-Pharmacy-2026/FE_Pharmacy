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
    <Card className={cn("rounded-2xl border border-border bg-card shadow-sm", className)} {...props}>
      {(title || description || actions) && (
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="space-y-1">
            {title && <CardTitle className="text-lg font-semibold text-card-foreground">{title}</CardTitle>}
            {description && <CardDescription className="text-muted-foreground">{description}</CardDescription>}
          </div>
          {actions && <div className="flex items-center space-x-2">{actions}</div>}
        </CardHeader>
      )}
      <CardContent className={cn(noPadding ? "p-0" : "pt-1 pb-5 px-5")}>
        {children}
      </CardContent>
      {footer && <CardFooter className="border-t border-border px-5 py-4">{footer}</CardFooter>}
    </Card>
  );
};
