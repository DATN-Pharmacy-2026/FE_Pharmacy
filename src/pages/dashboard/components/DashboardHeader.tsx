import React from 'react';
import { useAuth } from '@hooks/useAuth';
import { useBranchContext } from '@hooks/useBranchContext';
import { LayoutDashboard } from 'lucide-react';
import { AppPageHeader } from '@components/common';

import { useTranslation } from 'react-i18next';

const DashboardHeader: React.FC = () => {
  const { user } = useAuth();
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

