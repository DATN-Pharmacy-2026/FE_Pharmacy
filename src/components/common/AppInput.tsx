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
    const inputId = id || React.useId();
    
    return (
      <div className={cn("grid w-full items-center gap-1.5", className)}>
        {label && (
          <Label htmlFor={inputId}>
            {label}
            {required && <span className="text-destructive ml-1">*</span>}
          </Label>
        )}
        <Input
          ref={ref}
          id={inputId}
          className={cn(
            "h-10 rounded-xl border-[#D8E8FF] bg-white placeholder:text-[#94A3B8] focus-visible:ring-[#0068FF] focus-visible:border-[#0068FF]",
            error && "border-destructive focus-visible:ring-destructive"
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
