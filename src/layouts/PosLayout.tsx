import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { AppButton } from '@components/common';
import PermissionGate from '@components/auth/PermissionGate';

const PosLayout: React.FC = () => {
  const { selectedBranchName, selectedWarehouseName } = useBranchContext();
  const { logout, user } = useAuth();

  return (
    <div className='min-h-screen bg-slate-100' data-testid='pos-layout'>
      <header data-testid='pos-header' className='border-b bg-white'>
        <div className='mx-auto flex max-w-7xl items-center justify-between px-4 py-3'>
          <div className='flex items-center gap-4'>
            <Link to={ROUTE_PATHS.POS_SALE} className='text-lg font-bold'>POS</Link>
            <span className='rounded bg-slate-100 px-2 py-1 text-xs'>
              Thu ngân: {user?.fullName || user?.username || '-'}
            </span>
            <span data-testid='pos-current-branch' className='rounded bg-slate-100 px-2 py-1 text-xs'>
              Chi nhánh: {selectedBranchName || 'Chưa xác định chi nhánh'}
            </span>
            <span data-testid='pos-current-warehouse' className='rounded bg-slate-100 px-2 py-1 text-xs'>
              Kho: {selectedWarehouseName || 'Chưa xác định kho'}
            </span>
          </div>
          <div className='flex items-center gap-2'>
            <PermissionGate permissions={['pos.access']} hideWhenDenied>
              <Link data-testid='pos-switch-branch-button' to={ROUTE_PATHS.POS_SELECT_BRANCH} className='text-sm hover:text-primary'>
                Đổi chi nhánh
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access', 'pos.sell']} hideWhenDenied>
              <Link data-testid='pos-menu-item-sale' to={ROUTE_PATHS.POS_SALE} className='text-sm hover:text-primary'>
                Bán hàng POS
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access']} hideWhenDenied>
              <Link data-testid='pos-menu-item-receipts' to={ROUTE_PATHS.POS_RECEIPTS} className='text-sm hover:text-primary'>
                Hóa đơn
              </Link>
            </PermissionGate>
            <PermissionGate permissions={['pos.access', 'pos.shift.view']} hideWhenDenied>
              <span data-testid='pos-menu-item-shift' className='text-sm text-slate-600'>
                Ca bán hàng
              </span>
            </PermissionGate>
            <AppButton variant='ghost' onClick={() => void logout()}>Đăng xuất</AppButton>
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
