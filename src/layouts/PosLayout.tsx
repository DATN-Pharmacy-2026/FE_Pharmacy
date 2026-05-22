import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { AppButton } from '@components/common';
import PermissionGate from '@components/auth/PermissionGate';
import { useTranslation } from 'react-i18next';

const PosLayout: React.FC = () => {
  const { t } = useTranslation(['pos', 'common']);
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const { logout, user } = useAuth();

  return (
    <div className='min-h-screen bg-slate-100' data-testid='pos-layout'>
      <header data-testid='pos-header' className='border-b bg-white'>
        <div className='mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <Link to={ROUTE_PATHS.POS_SALE} className='text-lg font-bold'>
              {t('pos:layout.title')}
            </Link>
            <span className='rounded-xl bg-slate-100 px-3 py-2 text-xs'>{t('pos:layout.cashier')}: {user?.fullName || user?.username || '-'}</span>
            <span data-testid='pos-current-branch' className='rounded-xl bg-slate-100 px-3 py-2 text-xs'>
              {t('pos:layout.branch')}: {selectedBranchId || '-'}
            </span>
            <span data-testid='pos-current-warehouse' className='rounded-xl bg-slate-100 px-3 py-2 text-xs'>
              {t('pos:layout.warehouse')}: {selectedWarehouseId || '-'}
            </span>
          </div>
          <div className='flex flex-wrap items-center gap-4 text-sm'>
            <Link data-testid='pos-back-admin-button' to={ROUTE_PATHS.ADMIN_DASHBOARD} className='font-medium text-slate-700 hover:text-primary'>
              {t('pos:layout.backToAdmin')}
            </Link>
            <PermissionGate permissions={['pos.access']} hideWhenDenied>
              <Link data-testid='pos-switch-branch-button' to={ROUTE_PATHS.POS_SELECT_BRANCH} className='hover:text-primary'>
                {t('pos:layout.switchBranch')}
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access', 'pos.sell']} hideWhenDenied>
              <Link data-testid='pos-menu-item-sale' to={ROUTE_PATHS.POS_SALE} className='hover:text-primary'>
                {t('pos:layout.shift')}
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access']} hideWhenDenied>
              <Link data-testid='pos-menu-item-receipts' to={ROUTE_PATHS.POS_RECEIPTS} className='hover:text-primary'>
                {t('pos:layout.receipts')}
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access', 'pos.shift.view']} hideWhenDenied>
              <span data-testid='pos-menu-item-shift' className='text-slate-600'>
                {t('pos:layout.orders')}
              </span>
            </PermissionGate>
            <AppButton variant='ghost' onClick={() => void logout()}>
              {t('common:actions.logout')}
            </AppButton>
          </div>
        </div>
      </header>
      <main className='mx-auto max-w-7xl px-4 py-4'>
        <Outlet />
      </main>
    </div>
  );
};

export default PosLayout;
