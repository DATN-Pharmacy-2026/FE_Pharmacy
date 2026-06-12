import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import type { Product } from '@services/catalog/catalog.types';
import ProductCard from '../ProductCard';

interface BestSellerProductsSectionProps {
  products: Product[];
  loading: boolean;
  error: boolean;
  onAddToCart: (product: Product) => void;
  addingId: string | null;
}

const BestSellerProductsSection: React.FC<BestSellerProductsSectionProps> = ({
  products,
  loading,
  error,
  onAddToCart,
  addingId,
}) => {
  const { t } = useTranslation(['public']);

  if (!loading && !error && products.length === 0) {
    return null;
  }

  return (
    <section id="promotions" className="mx-auto w-full max-w-[1200px] px-4 md:px-6 mb-8">
      <div className="rounded-[24px] bg-[#EAF3FF] p-6 md:p-8">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold text-[#0F172A]">
            {t('publicHome.sections.bestSelling', { defaultValue: 'Sản phẩm bán chạy' })}
          </h2>
          <Link
            to={ROUTE_PATHS.PRODUCTS}
            className="group flex items-center gap-1 text-sm font-semibold text-[#0B5FFF] hover:text-[#0847C4]"
          >
            {t('publicHome.categories.viewAll', { defaultValue: 'Xem tất cả' })}
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {products.map((item) => (
          <ProductCard
            key={`${item.id}-best`}
            product={item}
            onAddToCart={onAddToCart}
            adding={addingId === item.id}
            variant="compact"
          />
        ))}

        {loading && Array.from({ length: 5 }).map((_, idx) => (
          <div key={`skeleton-${idx}`} className="flex flex-col overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-white h-full animate-pulse">
            <div className="aspect-[4/3] bg-slate-100" />
            <div className="p-3 flex flex-1 flex-col">
              <div className="h-4 w-full bg-slate-100 rounded mb-2" />
              <div className="h-4 w-2/3 bg-slate-100 rounded mb-4" />
              <div className="mt-auto h-6 w-1/2 bg-slate-100 rounded mb-3" />
              <div className="h-10 w-full bg-slate-100 rounded-xl" />
            </div>
          </div>
        ))}

        {error && products.length === 0 && (
          <div className="col-span-full rounded-[20px] border border-red-100 bg-red-50 p-8 text-center">
            <h3 className="text-base font-bold text-red-600">
              {t('publicHome.states.bestSellingLoadFail', { defaultValue: 'Không tải được sản phẩm bán chạy' })}
            </h3>
            <p className="mt-1 text-sm text-red-500">
              {t('publicHome.states.tryLater', { defaultValue: 'Vui lòng thử lại sau.' })}
            </p>
          </div>
        )}
      </div>
      </div>
    </section>
  );
};

export default BestSellerProductsSection;
