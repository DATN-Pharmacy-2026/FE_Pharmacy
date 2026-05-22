import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { AppButton, AppCard } from '@components/common';
import { useTranslation } from 'react-i18next';

const AccessDeniedPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation(['errors', 'common']);

  return (
    <div data-testid="forbidden-page" className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
      <AppCard className="max-w-md w-full p-8 shadow-lg">
        <div className="bg-destructive/10 p-6 rounded-full mb-6 mx-auto w-fit">
          <ShieldAlert className="h-16 w-16 text-destructive" />
        </div>
        <h1 className="text-3xl font-extrabold text-foreground mb-2">{t('errors:accessDenied.title')}</h1>
        <p className="text-muted-foreground mb-8">
          {t('errors:accessDenied.message')}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <AppButton
            onClick={() => window.history.back()}
            leftIcon={<ArrowLeft size={18} />}
            data-testid="forbidden-back-button"
          >
            {t('errors:accessDenied.back')}
          </AppButton>
          <AppButton
            variant="outline"
            onClick={() => navigate(ROUTE_PATHS.HOME)}
            leftIcon={<Home size={18} />}
          >
            {t('errors:accessDenied.home')}
          </AppButton>
        </div>
      </AppCard>
    </div>
  );
};

export default AccessDeniedPage;

