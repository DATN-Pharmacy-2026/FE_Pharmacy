import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  PackageSearch,
} from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import PermissionGate from '@components/auth/PermissionGate';
import { useTranslation } from 'react-i18next';
import '@styles/pos/layout.css';

type PosNavItem = {
  path: string;
  label: string;
  testId: string;
  icon: React.ElementType;
  permissions: string[];
};

const PosLayout: React.FC = () => {
  const { t } = useTranslation(['pos', 'common']);
  const { selectedBranchName, selectedWarehouseName } = useBranchContext();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const navItems: PosNavItem[] = [
    {
      path: ROUTE_PATHS.POS_DASHBOARD,
      label: 'Tổng quan',
      testId: 'pos-menu-item-dashboard',
      icon: LayoutDashboard,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.POS_SELECT_BRANCH,
      label: 'Đổi chi nhánh',
      testId: 'pos-switch-branch-button',
      icon: Building2,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.POS_SALE,
      label: 'Bán hàng POS',
      testId: 'pos-menu-item-sale',
      icon: MonitorSmartphone,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.POS_RECEIPTS,
      label: 'Đơn POS / Hóa đơn',
      testId: 'pos-menu-item-receipts',
      icon: ClipboardList,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.ADMIN_PAYMENTS,
      label: 'Thanh toán POS',
      testId: 'pos-menu-item-payments',
      icon: CreditCard,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.ADMIN_INVENTORY,
      label: 'Tồn kho / Tra cứu thuốc',
      testId: 'pos-menu-item-inventory',
      icon: PackageSearch,
      permissions: ['pos.access'],
    },
    {
      path: ROUTE_PATHS.POS_SHIFT,
      label: 'Doanh thu ca làm việc',
      testId: 'pos-menu-item-shift',
      icon: BarChart3,
      permissions: ['pos.access'],
    },
  ];

  return (
    <div className={`pos-layout-shell ${collapsed ? 'is-collapsed' : ''}`} data-testid='pos-layout'>
      <aside className='pos-layout-sidebar' data-testid='pos-sidebar'>
        <div className='pos-layout-brand'>
          <Link to={ROUTE_PATHS.POS_SALE} className='pos-layout-logo' aria-label='PharmPlus POS'>
            <span>P</span>
            {!collapsed && <strong>PharmPlus</strong>}
          </Link>
          <button
            type='button'
            className='pos-layout-collapse'
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className='pos-layout-nav' aria-label='POS navigation'>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <PermissionGate key={item.path} permissions={item.permissions} hideWhenDenied>
                <NavLink
                  data-testid={item.testId}
                  to={item.path}
                  className={({ isActive }) => `pos-layout-nav-item ${isActive ? 'is-active' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={20} />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              </PermissionGate>
            );
          })}
        </nav>

        <button className='pos-layout-logout' type='button' onClick={() => void logout()} title={collapsed ? t('common:actions.logout') : undefined}>
          <LogOut size={20} />
          {!collapsed && <span>{t('common:actions.logout')}</span>}
        </button>
      </aside>

      <div className='pos-layout-content'>
        <header data-testid='pos-header' className='pos-layout-header'>
          <div>
            <h1>{t('pos:layout.title')}</h1>
            <p>{t('pos:layout.cashier')}: {user?.fullName || user?.username || '-'}</p>
          </div>
          <div className='pos-layout-context'>
            <span data-testid='pos-current-branch'>{t('pos:layout.branch')}: {selectedBranchName || '-'}</span>
            <span data-testid='pos-current-warehouse'>{t('pos:layout.warehouse')}: {selectedWarehouseName || '-'}</span>
          </div>
        </header>

        <main className='pos-layout-main'>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PosLayout;
