import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useTranslation } from 'react-i18next';

const NotFoundPage: React.FC = () => {
  const { t } = useTranslation(['errors', 'common']);
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-6">
      <p className="text-base font-semibold text-primary">404</p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">{t('errors:notFound.title')}</h1>
      <p className="mt-6 text-base leading-7 text-muted-foreground">{t('errors:notFound.message')}</p>
      <div className="mt-10 flex items-center justify-center gap-x-6">
        <Link
          to={ROUTE_PATHS.DASHBOARD}
          className="rounded-md bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('common:actions.backToDashboard')}
        </Link>
        <a href="#" className="text-sm font-semibold text-foreground hover:text-primary">
          {t('common:actions.contactSupport', 'Contact support')} <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    </div>
  );
};

export default NotFoundPage;

