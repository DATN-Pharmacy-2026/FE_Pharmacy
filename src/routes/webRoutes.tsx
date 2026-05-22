import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import RoleProtectedRoute from './RoleProtectedRoute'
import { useAuth } from '@/contexts/auth.context'

// Lazy load pages to optimize bundling
const HomePage = React.lazy(() => import('@/features/customer/home/pages/Home'))
const ProductsPage = React.lazy(() => import('@/features/customer/products/pages/Products'))
const ProductDetailPage = React.lazy(() => import('@/features/customer/product-detail/pages/ProductDetail'))
const AuthPage = React.lazy(() => import('@/features/customer/auth/pages/Auth'))
const ChooseRolePage = React.lazy(() => import('@/features/customer/auth/pages/ChooseRole'))
const InternalLoginPage = React.lazy(() => import('@/features/customer/auth/pages/InternalLogin'))
const CartPage = React.lazy(() => import('@/features/customer/cart/pages/Cart'))
const CheckoutPage = React.lazy(() => import('@/features/customer/checkout/pages/Checkout'))
const AccountPage = React.lazy(() => import('@/features/customer/account/pages/Account'))
const OrdersPage = React.lazy(() => import('@/features/customer/orders/pages/Orders'))
const ReviewsPage = React.lazy(() => import('@/features/customer/reviews/pages/Reviews'))
const StoresPage = React.lazy(() => import('@/features/customer/stores/pages/Stores'))
const VerifyDrugPage = React.lazy(() => import('@/features/customer/verify/pages/VerifyDrug'))
const AdminLayout = React.lazy(() => import('@/features/admin/components/AdminLayout'))
const AdminDashboardPage = React.lazy(() => import('@/features/admin/dashboard/pages/Dashboard'))
const AdminInventoryPage = React.lazy(() => import('@/features/admin/inventory/pages/Inventory'))
const AdminPosPage = React.lazy(() => import('@/features/admin/orders/pages/Orders'))
const AdminCustomersPage = React.lazy(() => import('@/features/admin/customers/pages/Customers'))
const AdminReportsPage = React.lazy(() => import('@/features/admin/reports/pages/Reports'))
const AdminSettingsPage = React.lazy(() => import('@/features/admin/settings/pages/Settings'))

// Loading fallback component
const LoadingComponent = () => (
  <div className="flex justify-center items-center h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
  </div>
)

const AdminIndexRedirect: React.FC = () => {
  const { userRole } = useAuth()

  if (userRole === 'staff') {
    return <Navigate to="/admin/pos" replace />
  }

  return <Navigate to="/admin/dashboard" replace />
}

const WebRoutes: React.FC = () => {
  return (
    <React.Suspense fallback={<LoadingComponent />}>
      <Routes>
        {/* Role selection page - entry point */}
        <Route path="/choose-role" element={<ChooseRolePage />} />

        {/* Auth Routes */}
        <Route path="/login" element={<AuthPage />} />
        <Route path="/customer-login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/staff-login" element={<InternalLoginPage />} />
        <Route path="/admin-login" element={<InternalLoginPage />} />
        <Route path="/seller-login" element={<Navigate to="/staff-login" replace />} />

        {/* Customer public routes (browse without login) */}
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/stores" element={<StoresPage />} />
        <Route path="/verify" element={<VerifyDrugPage />} />

        {/* Customer protected routes (require login) */}
        <Route path="/cart" element={<ProtectedRoute element={<CartPage />} />} />
        <Route path="/checkout" element={<ProtectedRoute element={<CheckoutPage />} />} />
        <Route path="/account" element={<ProtectedRoute element={<AccountPage />} />} />
        <Route path="/orders" element={<ProtectedRoute element={<OrdersPage />} />} />
        <Route path="/reviews" element={<ProtectedRoute element={<ReviewsPage />} />} />

        <Route
          path="/admin"
          element={<RoleProtectedRoute element={<AdminLayout />} requiredRole={['staff', 'admin']} />}
        >
          <Route index element={<AdminIndexRedirect />} />
          <Route path="dashboard" element={<RoleProtectedRoute element={<AdminDashboardPage />} requiredRole="admin" />} />
          <Route path="inventory" element={<RoleProtectedRoute element={<AdminInventoryPage />} requiredRole={['staff', 'admin']} />} />
          <Route path="pos" element={<RoleProtectedRoute element={<AdminPosPage />} requiredRole={['staff', 'admin']} />} />
          <Route path="customers" element={<RoleProtectedRoute element={<AdminCustomersPage />} requiredRole="admin" />} />
          <Route path="reports" element={<RoleProtectedRoute element={<AdminReportsPage />} requiredRole="admin" />} />
          <Route path="settings" element={<RoleProtectedRoute element={<AdminSettingsPage />} requiredRole="admin" />} />
        </Route>

        <Route path="/seller/dashboard" element={<Navigate to="/admin/pos" replace />} />

        {/* Catch all - redirect to choose role */}
        <Route path="*" element={<Navigate to="/choose-role" replace />} />
      </Routes>
    </React.Suspense>
  )
}

export default WebRoutes
