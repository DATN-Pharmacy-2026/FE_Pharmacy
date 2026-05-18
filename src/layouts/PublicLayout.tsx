import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { AppInput } from '@components/common';

const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="public-layout">
      <header data-testid="public-header" className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Link to={ROUTE_PATHS.HOME} className="text-lg font-bold">PharmPlus</Link>
          <div className="flex-1">
            <AppInput data-testid="public-product-search" placeholder="Tìm thuốc..." />
          </div>
          <Link data-testid="public-nav-products" to={ROUTE_PATHS.PRODUCTS} className="text-sm font-medium hover:text-primary">Sản phẩm</Link>
          <Link data-testid="public-nav-stores" to={ROUTE_PATHS.STORES} className="text-sm font-medium hover:text-primary">Nhà thuốc</Link>
          <Link to={ROUTE_PATHS.CART} data-testid="public-cart-link" className="text-sm font-medium hover:text-primary">Giỏ hàng</Link>
          <Link to={ROUTE_PATHS.LOGIN} className="text-sm font-medium hover:text-primary">Đăng nhập</Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;
