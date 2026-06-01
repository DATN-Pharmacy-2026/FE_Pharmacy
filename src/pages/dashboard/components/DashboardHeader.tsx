import React from 'react';
import { AppPageHeader } from '@components/common';
import { useTranslation } from 'react-i18next';

const DashboardHeader: React.FC = () => {
  const { t } = useTranslation(['dashboard', 'common']);

  return (
    <AppPageHeader 
      title={t('dashboard:title')} 
      description={t('dashboard:subtitle')}
      className="mb-8"
    />
  );
};

export default DashboardHeader;

