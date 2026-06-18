import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  Bell,
  LogOut,
  Menu,
  User,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useAuth } from '@hooks/useAuth';
import { usePermission } from '@hooks/usePermission';
import { ADMIN_NAVIGATION_GROUPS, type NavigationGroup, type RouteMetadata } from '@routes/route-meta';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { AppButton } from '@components/common';
import BranchWarehouseSelector from '@components/context/BranchWarehouseSelector';
import InternalAssistantFloatingWidget from '@components/internal-assistant/InternalAssistantFloatingWidget';
import { useTranslation } from 'react-i18next';
import { ThemeToggle } from '@components/common/ThemeToggle';
import { getRoleCodes } from '@utils/access-control';

interface SidebarItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  testId?: string;
}

const SidebarItem: React.FC<SidebarItemProps & { collapsed?: boolean }> = ({
  to,
  icon,
  label,
  testId,
  collapsed = false,
}) => (
  <NavLink
    to={to}
    data-testid={testId}
    className={({ isActive }) =>
      cn(
        "flex cursor-pointer items-center rounded-lg px-4 py-3 text-sm font-medium transition-all duration-150",
        isActive
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        collapsed && "justify-center px-0"
      )
    }
    title={collapsed ? label : undefined}
  >
    <span className={cn(!collapsed && "mr-3")}>{icon}</span>
    {!collapsed && label}
  </NavLink>
);

const SidebarGroup: React.FC<{
  group: NavigationGroup;
  items: RouteMetadata[];
  collapsed?: boolean;
  t: (key: string) => string;
  navTestIdMap: Record<string, string>;
}> = ({ group, items, collapsed = false, t, navTestIdMap }) => {
  if (items.length === 0) return null;

  return (
    <section className="space-y-1">
      {!collapsed && (
        <div className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground/80">
          {t(`navigation:${group.labelKey}`)}
        </div>
      )}
      <div className="space-y-1">
        {items.map((item) => (
          <SidebarItem
            key={item.path}
            to={item.path}
            icon={<item.icon size={20} />}
            label={t(`navigation:${item.labelKey}`)}
            testId={navTestIdMap[item.path]}
            collapsed={collapsed}
          />
        ))}
      </div>
    </section>
  );
};

const MainLayout: React.FC = () => {
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const { user, logout } = useAuth();
  const { hasAllPermissions } = usePermission();
  const navigate = useNavigate();
  const { t } = useTranslation(['common', 'navigation', 'auth']);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN);
  };

  const roleCodes = getRoleCodes(user);
  const accountRoleLabel = user?.isSystemAdmin ? 'System Admin' : roleCodes[0] ?? 'Admin';
  const canUseInternalAssistant = hasAllPermissions(['chatbot.internal.read']);
  const filteredGroups = ADMIN_NAVIGATION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.permissions.length === 0 || hasAllPermissions(item.permissions),
    ),
  })).filter((group) => group.items.length > 0);
  const navTestIdMap: Record<string, string> = {
    [ROUTE_PATHS.ADMIN_DASHBOARD]: 'admin-menu-item-dashboard',
    [ROUTE_PATHS.POS_DASHBOARD]: 'admin-menu-item-pos-dashboard',
    [ROUTE_PATHS.USERS]: 'admin-menu-item-users',
    [ROUTE_PATHS.ROLES]: 'admin-menu-item-roles',
    [ROUTE_PATHS.ADMIN_PRODUCTS]: 'admin-menu-item-products',
    [ROUTE_PATHS.ADMIN_CATEGORIES]: 'admin-menu-item-categories',
    [ROUTE_PATHS.ADMIN_BRANDS]: 'admin-menu-item-brands',
    [ROUTE_PATHS.ADMIN_ORDERS]: 'admin-menu-item-orders',
    [ROUTE_PATHS.ADMIN_PAYMENTS]: 'admin-menu-item-payments',
    [ROUTE_PATHS.POS_PAYMENTS]: 'admin-menu-item-pos-payments',
    [ROUTE_PATHS.ADMIN_BRANCHES]: 'admin-menu-item-branches',
    [ROUTE_PATHS.ADMIN_WAREHOUSES]: 'admin-menu-item-warehouses',
    [ROUTE_PATHS.ADMIN_INVENTORY]: 'admin-menu-item-inventory',
    [ROUTE_PATHS.POS_INVENTORY]: 'admin-menu-item-pos-inventory',
    [ROUTE_PATHS.POS]: 'admin-menu-item-pos',
    [ROUTE_PATHS.POS_SELECT_BRANCH]: 'admin-menu-item-pos-select-branch',
    [ROUTE_PATHS.POS_SALE]: 'admin-menu-item-pos-sale',
    [ROUTE_PATHS.POS_RECEIPTS]: 'admin-menu-item-pos-orders',
    [ROUTE_PATHS.POS_SHIFT]: 'admin-menu-item-shift-revenue',
    [ROUTE_PATHS.ADMIN_NOTIFICATIONS]: 'admin-menu-item-notifications',
    [ROUTE_PATHS.ADMIN_INTERNAL_ASSISTANT]: 'admin-menu-item-internal-assistant',
    [ROUTE_PATHS.ADMIN_CHATBOT_TICKETS]: 'admin-menu-item-chatbot-tickets',
    [ROUTE_PATHS.ADMIN_AUDIT_LOGS]: 'admin-menu-item-audit-logs',
    [ROUTE_PATHS.ADMIN_SETTINGS]: 'admin-menu-item-settings',
  };

  const SidebarContent = (
    <div className="h-full flex flex-col bg-background">
      {/* Sidebar Header */}
      <div className="h-16 flex items-center px-6 border-b">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold">
            P
          </div>
          <span className="ml-3 font-bold text-xl text-foreground truncate">
            PharmPlus
          </span>
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {filteredGroups.map((group) => (
          <SidebarGroup key={group.key} group={group} items={group.items} t={t} navTestIdMap={navTestIdMap} />
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t">
        <AppButton
          data-testid="logout-button"
          variant="ghost"
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={handleLogout}
          leftIcon={<LogOut size={20} />}
        >
          {t('common:actions.logout')}
        </AppButton>
      </div>
    </div>
  );

  return (
    <div className="admin-template min-h-screen flex" data-testid="admin-layout">
      {/* Desktop Sidebar */}
      <aside
        data-testid="admin-sidebar"
        className={cn(
          "hidden md:block border-r border-border bg-card shadow-sm transition-all duration-300 ease-in-out",
          isDesktopSidebarOpen ? "w-64" : "w-20"
        )}
      >
        <div className="h-full flex flex-col">
          {/* Sidebar Header */}
          <div className="h-16 flex items-center px-6 border-b">
            <div className={cn("flex items-center", !isDesktopSidebarOpen && "md:justify-center w-full")}>
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold shrink-0">
                P
              </div>
              {isDesktopSidebarOpen && (
                <span className="ml-3 font-bold text-xl text-foreground truncate">
                  PharmPlus
                </span>
              )}
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto px-3 py-4">
            {filteredGroups.map((group) => (
              <SidebarGroup
                key={group.key}
                group={group}
                items={group.items}
                collapsed={!isDesktopSidebarOpen}
                t={t}
                navTestIdMap={navTestIdMap}
              />
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div className="p-4 border-t">
            <AppButton
              data-testid="logout-button"
              variant="ghost"
              className={cn("w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10", !isDesktopSidebarOpen && "justify-center p-0")}
              onClick={handleLogout}
              title={!isDesktopSidebarOpen ? t('common:actions.logout') : ""}
            >
              <LogOut size={20} className={cn(isDesktopSidebarOpen && "mr-3")} />
              {isDesktopSidebarOpen && t('common:actions.logout')}
            </AppButton>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header data-testid="admin-header" className="h-16 border-b border-border bg-background/95 shadow-sm backdrop-blur flex items-center justify-between px-4 md:px-8 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            {/* Mobile Sidebar Toggle */}
            <Sheet>
              <SheetTrigger asChild>
                <AppButton variant="ghost" size="icon" className="md:hidden">
                  <Menu size={24} />
                </AppButton>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64">
                <SheetHeader className="sr-only">
                  <SheetTitle>{t('navigation:mobileMenu')}</SheetTitle>
                </SheetHeader>
                {SidebarContent}
              </SheetContent>
            </Sheet>

            {/* Desktop Sidebar Toggle */}
            <AppButton
              variant="ghost"
              size="icon"
              className="hidden md:flex text-muted-foreground"
              onClick={() => setIsDesktopSidebarOpen(!isDesktopSidebarOpen)}
            >
              <Menu size={20} />
            </AppButton>
            
            <div className="hidden xl:block">
              <h2 className="text-lg font-semibold text-foreground">
                {t('navigation:systemTitle')}
              </h2>
            </div>
          </div>

          <div className="flex-1 flex justify-center px-4 max-w-2xl mx-auto">
            <BranchWarehouseSelector />
          </div>

          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <AppButton
              data-testid="notification-bell"
              variant="ghost"
              size="icon"
              onClick={() => navigate(ROUTE_PATHS.ADMIN_NOTIFICATIONS)}
            >
              <Bell size={18} />
            </AppButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <AppButton data-testid="user-menu" variant="ghost" className="h-10 pl-2 pr-1 gap-2 hover:bg-muted">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <User size={18} />
                  </div>
                  <div className="flex flex-col text-left hidden sm:flex">
                    <span className="text-sm font-medium leading-none">{user?.fullName || user?.username || 'User'}</span>
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
                      {accountRoleLabel}
                    </span>
                  </div>
                  <ChevronDown size={14} className="text-muted-foreground" />
                </AppButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => navigate(ROUTE_PATHS.ADMIN_SETTINGS)}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t('navigation:settings')}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t('common:actions.logout')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-background p-4 md:p-6">
          <div className="admin-content-wrap mx-auto w-full max-w-none">
            <Outlet />
          </div>
        </main>
      </div>
      {canUseInternalAssistant ? <InternalAssistantFloatingWidget /> : null}
    </div>
  );
};

export default MainLayout;
