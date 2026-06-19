import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AuthLayout from '@layouts/AuthLayout';
import MainLayout from '@layouts/MainLayout';
import PublicLayout from '@layouts/PublicLayout';
import PosLayout from '@layouts/PosLayout';
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';
import PermissionGuard from '@components/auth/PermissionGuard';
import AdminRoute from './AdminRoute';
import PosRoute from './PosRoute';
import { ROUTE_PATHS } from './route-paths';
import { ROUTE_PERMISSIONS } from '@/config/routePermissions';
import { useAuth } from '@hooks/useAuth';
import { ADMIN_ROLE_CODES, POS_ROLE_CODES, resolveDefaultAppRoute } from '@utils/access-control';

const LoginPage = lazy(() => import('@pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@pages/auth/ResetPasswordPage'));
const PublicHomePage = lazy(() => import('@pages/public/PublicHomePage'));
const StoresPage = lazy(() => import('@pages/stores/StoresPage'));
const ProductsPage = lazy(() => import('@pages/products/ProductsPage'));
const ProductDetailPage = lazy(() => import('@pages/products/ProductDetailPage'));
const PublicCategoriesPage = lazy(() => import('@pages/categories/PublicCategoriesPage'));
const PublicPromotionsPage = lazy(() => import('@pages/promotions/PublicPromotionsPage'));
const CartPage = lazy(() => import('@pages/cart/CartPage'));
const CheckoutPage = lazy(() => import('@pages/checkout/CheckoutPage'));
const CheckoutSuccessPage = lazy(() => import('@pages/checkout/CheckoutSuccessPage'));
const OrdersPage = lazy(() => import('@pages/orders/OrdersPage'));
const OrderDetailPage = lazy(() => import('@pages/orders/OrderDetailPage'));
const AccountPage = lazy(() => import('@pages/account/AccountPage'));
const WishlistPage = lazy(() => import('@pages/wishlist/WishlistPage'));
const UserNotificationsPage = lazy(() => import('@pages/notifications/UserNotificationsPage'));
const PaymentSuccessPage = lazy(() => import('@pages/payments/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('@pages/payments/PaymentFailedPage'));

const DashboardPage = lazy(() => import('@pages/dashboard/DashboardPage'));
const UsersPage = lazy(() => import('@pages/users/UsersPage'));
const RolesPage = lazy(() => import('@pages/roles/RolesPage'));
const PermissionsPage = lazy(() => import('@pages/permissions/PermissionsPage'));
const CategoriesPage = lazy(() => import('@pages/categories/CategoriesPage'));
const BrandsPage = lazy(() => import('@pages/brands/BrandsPage'));
const PaymentsPage = lazy(() => import('@pages/payments/PaymentsPage'));
const BranchesPage = lazy(() => import('@pages/branches/BranchesPage'));
const WarehousesPage = lazy(() => import('@pages/warehouses/WarehousesPage'));
const InventoryPage = lazy(() => import('@pages/inventory/InventoryPage'));
const BatchesPage = lazy(() => import('@pages/batches/BatchesPage'));
const ReportsPage = lazy(() => import('@pages/reports/ReportsPage'));
const ReportDetailPage = lazy(() => import('@pages/reports/ReportDetailPage'));
const ReportExportsPage = lazy(() => import('@pages/report-exports/ReportExportsPage'));
const NotificationsPage = lazy(() => import('@pages/notifications/NotificationsPage'));
const ChatbotSupportTicketsPage = lazy(() => import('@pages/chatbot/ChatbotSupportTicketsPage'));
const InternalAssistantPage = lazy(() => import('@pages/chatbot/InternalAssistantPage'));
const NotificationPreferencesPage = lazy(() => import('@pages/notifications/NotificationPreferencesPage'));
const NotificationTemplatesPage = lazy(() => import('@pages/notifications/NotificationTemplatesPage'));
const SettingsPage = lazy(() => import('@pages/settings/SettingsPage'));
const AuditLogsPage = lazy(() => import('@pages/audit-logs/AuditLogsPage'));
const PurchaseRequestsPage = lazy(() => import('@pages/purchase-orders/PurchaseOrdersPage'));
const PurchaseOrderDetailPage = lazy(() => import('@pages/purchase-orders/PurchaseOrderDetailPage'));
const GoodsReceiptsPage = lazy(() => import('@pages/goods-receipts/GoodsReceiptsPage'));
const GoodsReceiptDetailPage = lazy(() => import('@pages/goods-receipts/GoodsReceiptDetailPage'));
const StockTransfersPage = lazy(() => import('@pages/stock-transfers/StockTransfersPage'));
const StockTransferDetailPage = lazy(() => import('@pages/stock-transfers/StockTransferDetailPage'));

const PosEntryPage = lazy(() => import('@pages/pos/PosEntryPage'));
const PosLoginPage = lazy(() => import('@pages/pos/PosLoginPage'));
const PosSelectBranchPage = lazy(() => import('@pages/pos/PosSelectBranchPage'));
const PosSalePage = lazy(() => import('@pages/pos/PosSalePage'));
const PosDashboardPage = lazy(() => import('@pages/pos/PosDashboardPage'));
const PosReceiptPage = lazy(() => import('@pages/pos/PosReceiptPage'));
const PosReceiptsPage = lazy(() => import('@pages/pos/PosReceiptsPage'));
const PosPaymentsPage = lazy(() => import('@pages/pos/PosPaymentsPage'));
const PosShiftPage = lazy(() => import('@pages/pos/PosShiftPage'));
const PosTicketsPage = lazy(() => import('@pages/pos/PosTicketsPage'));
const NotFoundPage = lazy(() => import('@pages/not-found/NotFoundPage'));
const AccessDeniedPage = lazy(() => import('@pages/access-denied/AccessDeniedPage'));

const ROUTE_ROLE_FALLBACKS: Record<string, string[]> = {
  [ROUTE_PATHS.ADMIN_DASHBOARD]: [...ADMIN_ROLE_CODES],
  [ROUTE_PATHS.POS]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_DASHBOARD]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_SELECT_BRANCH]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_SALE]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_RECEIPTS]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_RECEIPT_DETAIL]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_PAYMENTS]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_INVENTORY]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_SHIFT]: [...POS_ROLE_CODES],
  [ROUTE_PATHS.POS_TICKETS]: [...POS_ROLE_CODES],
};

const withPermissions = (path: string, element: React.ReactNode) => {
  const permissions = ROUTE_PERMISSIONS[path];
  const roles = ROUTE_ROLE_FALLBACKS[path];
  if (!permissions?.length && !roles?.length) return element;
  return (
    <PermissionGuard roles={roles} permissions={permissions} mode="all">
      {element}
    </PermissionGuard>
  );
};

const DashboardRedirect: React.FC = () => {
  const { isAuthenticated, isLoadingCurrentUser, user } = useAuth();

  if (isLoadingCurrentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTE_PATHS.LOGIN} replace />;
  }

  return <Navigate to={resolveDefaultAppRoute(user!)} replace />;
};

const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-600" /></div>}>
      <Routes>
        <Route element={<GuestRoute><AuthLayout /></GuestRoute>}>
          <Route path={ROUTE_PATHS.LOGIN} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.REGISTER} element={<RegisterPage />} />
          <Route path={ROUTE_PATHS.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTE_PATHS.RESET_PASSWORD} element={<ResetPasswordPage />} />
          <Route path={ROUTE_PATHS.POS_LOGIN} element={<PosLoginPage />} />
        </Route>

        <Route element={<PublicLayout />}>
          <Route path={ROUTE_PATHS.HOME} element={<PublicHomePage />} />
          <Route path={ROUTE_PATHS.PRODUCTS} element={<ProductsPage />} />
          <Route path={ROUTE_PATHS.PUBLIC_CATEGORIES} element={<PublicCategoriesPage />} />
          <Route path={ROUTE_PATHS.PROMOTIONS} element={<PublicPromotionsPage />} />
          <Route path={ROUTE_PATHS.PRODUCT_DETAIL} element={<ProductDetailPage />} />
          <Route path={ROUTE_PATHS.STORES} element={<StoresPage />} />
          <Route path={ROUTE_PATHS.CART} element={<CartPage />} />
          <Route path={ROUTE_PATHS.CHECKOUT} element={<ProtectedRoute>{withPermissions(ROUTE_PATHS.CHECKOUT, <CheckoutPage />)}</ProtectedRoute>} />
          <Route path={ROUTE_PATHS.CHECKOUT_SUCCESS} element={<ProtectedRoute>{withPermissions(ROUTE_PATHS.MY_ORDERS, <CheckoutSuccessPage />)}</ProtectedRoute>} />
          <Route path={ROUTE_PATHS.PAYMENT_SUCCESS} element={<PaymentSuccessPage />} />
          <Route path={ROUTE_PATHS.PAYMENT_FAILED} element={<PaymentFailedPage />} />
          <Route path={ROUTE_PATHS.MY_ORDERS} element={<ProtectedRoute>{withPermissions(ROUTE_PATHS.MY_ORDERS, <OrdersPage />)}</ProtectedRoute>} />
          <Route path={ROUTE_PATHS.MY_ORDER_DETAIL} element={<ProtectedRoute>{withPermissions(ROUTE_PATHS.MY_ORDER_DETAIL, <OrderDetailPage />)}</ProtectedRoute>} />
          <Route path={ROUTE_PATHS.MY_ACCOUNT} element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
          <Route path={ROUTE_PATHS.WISHLIST} element={<ProtectedRoute><WishlistPage /></ProtectedRoute>} />
          <Route path={ROUTE_PATHS.MY_NOTIFICATIONS} element={<ProtectedRoute><UserNotificationsPage /></ProtectedRoute>} />
        </Route>

        <Route path={ROUTE_PATHS.ADMIN} element={<ProtectedRoute><AdminRoute><Navigate to={ROUTE_PATHS.ADMIN_DASHBOARD} replace /></AdminRoute></ProtectedRoute>} />
        <Route element={<ProtectedRoute><AdminRoute><MainLayout /></AdminRoute></ProtectedRoute>}>
          <Route path={ROUTE_PATHS.ADMIN_DASHBOARD} element={withPermissions(ROUTE_PATHS.ADMIN_DASHBOARD, <DashboardPage />)} />
          <Route path={ROUTE_PATHS.USERS} element={withPermissions(ROUTE_PATHS.USERS, <UsersPage />)} />
          <Route path={ROUTE_PATHS.USER_DETAIL} element={withPermissions(ROUTE_PATHS.USER_DETAIL, <UsersPage />)} />
          <Route path={ROUTE_PATHS.ROLES} element={withPermissions(ROUTE_PATHS.ROLES, <RolesPage />)} />
          <Route path={ROUTE_PATHS.PERMISSIONS} element={withPermissions(ROUTE_PATHS.PERMISSIONS, <PermissionsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_PRODUCTS} element={withPermissions(ROUTE_PATHS.ADMIN_PRODUCTS, <ProductsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_CATEGORIES} element={withPermissions(ROUTE_PATHS.ADMIN_CATEGORIES, <CategoriesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_BRANDS} element={withPermissions(ROUTE_PATHS.ADMIN_BRANDS, <BrandsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_ORDERS} element={withPermissions(ROUTE_PATHS.ADMIN_ORDERS, <OrdersPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_ORDER_DETAIL} element={withPermissions(ROUTE_PATHS.ADMIN_ORDER_DETAIL, <OrderDetailPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_PAYMENTS} element={withPermissions(ROUTE_PATHS.ADMIN_PAYMENTS, <PaymentsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_BRANCHES} element={withPermissions(ROUTE_PATHS.ADMIN_BRANCHES, <BranchesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_WAREHOUSES} element={withPermissions(ROUTE_PATHS.ADMIN_WAREHOUSES, <WarehousesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_INVENTORY} element={withPermissions(ROUTE_PATHS.ADMIN_INVENTORY, <InventoryPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_BATCHES} element={withPermissions(ROUTE_PATHS.ADMIN_BATCHES, <BatchesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_PURCHASE_REQUESTS} element={withPermissions(ROUTE_PATHS.ADMIN_PURCHASE_REQUESTS, <PurchaseRequestsPage />)} />
          <Route path={ROUTE_PATHS.PURCHASE_ORDER_DETAIL} element={withPermissions(ROUTE_PATHS.PURCHASE_ORDER_DETAIL, <PurchaseOrderDetailPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_GOODS_RECEIPTS} element={withPermissions(ROUTE_PATHS.ADMIN_GOODS_RECEIPTS, <GoodsReceiptsPage />)} />
          <Route path={ROUTE_PATHS.GOODS_RECEIPT_DETAIL} element={withPermissions(ROUTE_PATHS.GOODS_RECEIPT_DETAIL, <GoodsReceiptDetailPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_STOCK_TRANSFERS} element={withPermissions(ROUTE_PATHS.ADMIN_STOCK_TRANSFERS, <StockTransfersPage />)} />
          <Route path={ROUTE_PATHS.STOCK_TRANSFER_DETAIL} element={withPermissions(ROUTE_PATHS.STOCK_TRANSFER_DETAIL, <StockTransferDetailPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_REPORTS} element={withPermissions(ROUTE_PATHS.ADMIN_REPORTS, <ReportsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_REPORT_DETAIL} element={withPermissions(ROUTE_PATHS.ADMIN_REPORT_DETAIL, <ReportDetailPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_REPORT_EXPORTS} element={withPermissions(ROUTE_PATHS.ADMIN_REPORT_EXPORTS, <ReportExportsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_NOTIFICATIONS} element={withPermissions(ROUTE_PATHS.ADMIN_NOTIFICATIONS, <NotificationsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_INTERNAL_ASSISTANT} element={withPermissions(ROUTE_PATHS.ADMIN_INTERNAL_ASSISTANT, <InternalAssistantPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_CHATBOT_TICKETS} element={withPermissions(ROUTE_PATHS.ADMIN_CHATBOT_TICKETS, <ChatbotSupportTicketsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_NOTIFICATION_PREFERENCES} element={withPermissions(ROUTE_PATHS.ADMIN_NOTIFICATION_PREFERENCES, <NotificationPreferencesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_NOTIFICATION_TEMPLATES} element={withPermissions(ROUTE_PATHS.ADMIN_NOTIFICATION_TEMPLATES, <NotificationTemplatesPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_AUDIT_LOGS} element={withPermissions(ROUTE_PATHS.ADMIN_AUDIT_LOGS, <AuditLogsPage />)} />
          <Route path={ROUTE_PATHS.ADMIN_SETTINGS} element={withPermissions(ROUTE_PATHS.ADMIN_SETTINGS, <SettingsPage />)} />
        </Route>

        <Route path={ROUTE_PATHS.POS} element={<PosRoute><PosEntryPage /></PosRoute>} />
        <Route element={<ProtectedRoute><PosRoute><PosLayout /></PosRoute></ProtectedRoute>}>
          <Route path={ROUTE_PATHS.POS_DASHBOARD} element={withPermissions(ROUTE_PATHS.POS_DASHBOARD, <PosDashboardPage />)} />
          <Route path={ROUTE_PATHS.POS_SELECT_BRANCH} element={withPermissions(ROUTE_PATHS.POS_SELECT_BRANCH, <PosSelectBranchPage />)} />
          <Route path={ROUTE_PATHS.POS_SALE} element={withPermissions(ROUTE_PATHS.POS_SALE, <PosSalePage />)} />
          <Route path={ROUTE_PATHS.POS_RECEIPTS} element={withPermissions(ROUTE_PATHS.POS_RECEIPTS, <PosReceiptsPage />)} />
          <Route path={ROUTE_PATHS.POS_RECEIPT_DETAIL} element={withPermissions(ROUTE_PATHS.POS_RECEIPT_DETAIL, <PosReceiptPage />)} />
          <Route path={ROUTE_PATHS.POS_PAYMENTS} element={withPermissions(ROUTE_PATHS.POS_PAYMENTS, <PosPaymentsPage />)} />
          <Route path={ROUTE_PATHS.POS_INVENTORY} element={withPermissions(ROUTE_PATHS.POS_INVENTORY, <InventoryPage />)} />
          <Route path={ROUTE_PATHS.POS_SHIFT} element={withPermissions(ROUTE_PATHS.POS_SHIFT, <PosShiftPage />)} />
          <Route path={ROUTE_PATHS.POS_TICKETS} element={withPermissions(ROUTE_PATHS.POS_TICKETS, <PosTicketsPage />)} />
        </Route>

        <Route path={ROUTE_PATHS.DASHBOARD} element={<DashboardRedirect />} />
        <Route path={ROUTE_PATHS.BRANCHES} element={<Navigate to={ROUTE_PATHS.ADMIN_BRANCHES} replace />} />
        <Route path={ROUTE_PATHS.WAREHOUSES} element={<Navigate to={ROUTE_PATHS.ADMIN_WAREHOUSES} replace />} />
        <Route path={ROUTE_PATHS.INVENTORY} element={<Navigate to={ROUTE_PATHS.ADMIN_INVENTORY} replace />} />
        <Route path={ROUTE_PATHS.BATCHES} element={<Navigate to={ROUTE_PATHS.ADMIN_BATCHES} replace />} />
        <Route path={ROUTE_PATHS.ORDERS} element={<Navigate to={ROUTE_PATHS.ADMIN_ORDERS} replace />} />
        <Route path={ROUTE_PATHS.ORDER_DETAIL} element={<Navigate to={ROUTE_PATHS.ADMIN_ORDERS} replace />} />
        <Route path={ROUTE_PATHS.PAYMENTS} element={<Navigate to={ROUTE_PATHS.ADMIN_PAYMENTS} replace />} />
        <Route path={ROUTE_PATHS.REPORTS} element={<Navigate to={ROUTE_PATHS.ADMIN_REPORTS} replace />} />
        <Route path={ROUTE_PATHS.REPORT_DETAIL} element={<Navigate to={ROUTE_PATHS.ADMIN_REPORTS} replace />} />
        <Route path={ROUTE_PATHS.REPORT_EXPORTS} element={<Navigate to={ROUTE_PATHS.ADMIN_REPORT_EXPORTS} replace />} />
        <Route path={ROUTE_PATHS.NOTIFICATIONS} element={<Navigate to={ROUTE_PATHS.ADMIN_NOTIFICATIONS} replace />} />
        <Route path={ROUTE_PATHS.AUDIT_LOGS} element={<Navigate to={ROUTE_PATHS.ADMIN_AUDIT_LOGS} replace />} />
        <Route path={ROUTE_PATHS.SETTINGS} element={<Navigate to={ROUTE_PATHS.ADMIN_SETTINGS} replace />} />
        <Route path={ROUTE_PATHS.RECEIPTS} element={<Navigate to={ROUTE_PATHS.POS_SALE} replace />} />
        <Route path={ROUTE_PATHS.RECEIPT_DETAIL} element={<Navigate to={ROUTE_PATHS.POS_SALE} replace />} />

        <Route path={ROUTE_PATHS.FORBIDDEN} element={<AccessDeniedPage />} />
        <Route path={ROUTE_PATHS.NOT_FOUND} element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
