import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LogOut,
  MonitorSmartphone,
  PackageSearch,
  Ticket,
} from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { notificationEventApi } from '@services/notification/notification.api';
import '@styles/pos/layout.css';

type PosNavItem = {
  path: string;
  label: string;
  testId: string;
  icon: React.ElementType;
};

const PosLayout: React.FC = () => {
  const { t } = useTranslation(['pos', 'common']);
  const { selectedBranchName, selectedWarehouseName } = useBranchContext();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const navigate = useNavigate();

  const navItems: PosNavItem[] = [
    {
      path: ROUTE_PATHS.POS_SHIFT,
      label: t('pos:layout.menu.dashboard', { defaultValue: 'Tổng quan' }),
      testId: 'pos-menu-item-shift',
      icon: BarChart3,
    },
    {
      path: ROUTE_PATHS.POS_SELECT_BRANCH,
      label: t('pos:layout.menu.switchBranch', { defaultValue: 'Đổi chi nhánh' }),
      testId: 'pos-switch-branch-button',
      icon: Building2,
    },
    {
      path: ROUTE_PATHS.POS_SALE,
      label: t('pos:layout.menu.posSale', { defaultValue: 'Bán hàng POS' }),
      testId: 'pos-menu-item-sale',
      icon: MonitorSmartphone,
    },
    {
      path: ROUTE_PATHS.POS_RECEIPTS,
      label: t('pos:layout.menu.posOrders', { defaultValue: 'Đơn POS / Hóa đơn' }),
      testId: 'pos-menu-item-receipts',
      icon: ClipboardList,
    },
    {
      path: ROUTE_PATHS.POS_TICKETS,
      label: t('pos:layout.menu.posTickets', { defaultValue: 'Ticket hỗ trợ' }),
      testId: 'pos-menu-item-tickets',
      icon: Ticket,
    },
    {
      path: ROUTE_PATHS.POS_INVENTORY,
      label: t('pos:layout.menu.inventoryLookup', { defaultValue: 'Tồn kho / Tra cứu thuốc' }),
      testId: 'pos-menu-item-inventory',
      icon: PackageSearch,
    },
  ];

  useEffect(() => {
    let active = true;

    const loadUnreadCount = async () => {
      if (!user?.id) {
        if (active) setUnreadNotificationCount(0);
        return;
      }

      try {
        const response = await notificationEventApi.list({
          recipientUserId: user.id,
          unreadOnly: true,
          page: 1,
          limit: 1,
          sourceService: 'chatbot-service',
          sourceModule: 'handoff',
        });
        if (active) {
          setUnreadNotificationCount(response.meta?.total ?? 0);
        }
      } catch {
        if (active) {
          setUnreadNotificationCount(0);
        }
      }
    };

    void loadUnreadCount();
    const timer = window.setInterval(() => {
      void loadUnreadCount();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id]);

  return (
    <div
      className={`pos-layout-shell ${collapsed ? 'is-collapsed' : ''}`}
      data-testid="pos-layout"
    >
      <aside className="pos-layout-sidebar" data-testid="pos-sidebar">
        <div className="pos-layout-brand">
          <Link
            to={ROUTE_PATHS.POS_SALE}
            className="pos-layout-logo"
            aria-label="PharmPlus POS"
          >
            <span>P</span>
            {!collapsed && <strong>PharmPlus</strong>}
          </Link>
          <button
            type="button"
            className="pos-layout-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Mo rong menu' : 'Thu gon menu'}
            title={collapsed ? 'Mo rong menu' : 'Thu gon menu'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="pos-layout-nav" aria-label="POS navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                data-testid={item.testId}
                to={item.path}
                className={({ isActive }) =>
                  `pos-layout-nav-item ${isActive ? 'is-active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon size={20} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <button
          className="pos-layout-logout"
          type="button"
          onClick={() => void logout()}
          title={collapsed ? t('common:actions.logout') : undefined}
        >
          <LogOut size={20} />
          {!collapsed && <span>{t('common:actions.logout')}</span>}
        </button>
      </aside>

      <div className="pos-layout-content">
        <header data-testid="pos-header" className="pos-layout-header">
          <div>
            <h1>{t('pos:layout.title')}</h1>
            <p>
              {t('pos:layout.cashier')}: {user?.fullName || user?.username || '-'}
            </p>
          </div>
          <div className="pos-layout-context">
            <button
              type="button"
              className="relative rounded-full border border-border/70 bg-card p-2 text-foreground transition hover:bg-muted"
              onClick={() => navigate(ROUTE_PATHS.POS_TICKETS)}
              aria-label="Mo ticket ho tro"
              title="Mo ticket ho tro"
            >
              <Bell size={18} />
              {unreadNotificationCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </span>
              ) : null}
            </button>
            <span data-testid="pos-current-branch">
              {t('pos:layout.branch')}: {selectedBranchName || '-'}
            </span>
            <span data-testid="pos-current-warehouse">
              {t('pos:layout.warehouse')}: {selectedWarehouseName || '-'}
            </span>
          </div>
        </header>

        <main className="pos-layout-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PosLayout;
