import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export interface AppInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
}

export const AppInput = React.forwardRef<HTMLInputElement, AppInputProps>(
  ({ label, error, helperText, required, className, id, ...props }, ref) => {
    const reactId = React.useId();
    const inputId = id ?? reactId;
    
    return (
      <div className={cn("grid w-full items-center gap-1.5", className)}>
        {label && (
          <Label htmlFor={inputId}>
            {label}
            {required && <span className="ml-1 text-destructive">*</span>}
          </Label>
        )}
        <Input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            "h-10 rounded-xl border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:border-ring",
            error && "!border-destructive focus-visible:!border-destructive focus-visible:!ring-destructive/30"
          )}
          {...props}
        />
        {error && <p className="text-xs font-medium text-destructive">{error}</p>}
        {!error && helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}
      </div>
    );
  }
);

AppInput.displayName = 'AppInput';
