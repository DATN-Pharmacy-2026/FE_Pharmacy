import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AppButton } from './AppButton';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface ErrorStateProps {
  title?: string;
  message: string;
  retry?: () => void;
  className?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({ 
  title, 
  message, 
  retry,
  className
}) => {
  const { t } = useTranslation('common');
  return (
    <div className={cn("error-state-block rounded-xl border border-red-200 bg-red-50/70 p-5 dark:border-red-900/60 dark:bg-red-950/20", className)}>
      <Alert variant="destructive" className="border-none bg-transparent p-0">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{title ?? t('states.error')}</AlertTitle>
        <AlertDescription className="mt-2">
          {message}
          {retry && (
            <div className="mt-4">
                <AppButton 
                  variant="outline" 
                  size="sm" 
                  onClick={retry}
                  className="retry-button bg-white hover:bg-destructive/10"
                  leftIcon={<RotateCcw size={14} />}
                >
                {t('states.tryAgain')}
              </AppButton>
            </div>
          )}
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default ErrorState;
