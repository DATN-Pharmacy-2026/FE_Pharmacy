import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '@hooks/usePermission';
import { DASHBOARD_QUICK_ACTIONS } from '@constants/dashboard';
import { AppButton, SectionHeader } from '@components/common';

const DashboardQuickActions: React.FC = () => {
  const navigate = useNavigate();
  const { canAccess } = usePermission();

  const allowedActions = DASHBOARD_QUICK_ACTIONS.filter(action => 
    canAccess({ permissions: action.permissions })
  );

  if (allowedActions.length === 0) return null;

  return (
    <div className="space-y-4">
      <SectionHeader title="Quick Actions" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {allowedActions.map((action) => (
          <AppButton
            key={action.id}
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2 hover:bg-primary/5 hover:border-primary/50 transition-all"
            onClick={() => navigate(action.path)}
          >
            <action.icon size={24} className="text-primary" />
            <span className="font-semibold text-foreground">{action.label}</span>
          </AppButton>
        ))}
      </div>
    </div>
  );
};

export default DashboardQuickActions;

