import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';

const PublicHomePage: React.FC = () => {
  return (
    <div data-testid="public-home-page" className="space-y-6">
      <h1 className="text-3xl font-bold">Nhà thuốc trực tuyến</h1>
      <p className="text-slate-600">Tìm thuốc, kiểm tra cửa hàng và đặt mua online.</p>
      <div className="flex flex-wrap gap-3">
        <Link data-testid="public-products-link" to={ROUTE_PATHS.PRODUCTS} className="rounded bg-primary px-4 py-2 text-white">
          Tìm thuốc
        </Link>
        <Link data-testid="public-stores-link" to={ROUTE_PATHS.STORES} className="rounded border px-4 py-2">
          Kiểm tra còn hàng
        </Link>
        <Link to={ROUTE_PATHS.CHECKOUT} className="rounded border px-4 py-2">
          Đặt mua online
        </Link>
      </div>
    </div>
  );
};

export default PublicHomePage;
