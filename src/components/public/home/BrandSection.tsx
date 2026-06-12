import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import type { Brand } from '@services/catalog/catalog.types';

interface BrandSectionProps {
  brands: Brand[];
  loading: boolean;
  error: boolean;
}

const BrandSection: React.FC<BrandSectionProps> = ({ brands, loading, error }) => {
  const { t } = useTranslation(['public']);

  if (!loading && !error && brands.length === 0) {
    return null;
  }

  const displayBrands = brands.slice(0, 6);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 md:px-6 mb-8">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-[20px] font-extrabold tracking-tight text-[#0F172A]">
          {t('publicHome.brands.title', { defaultValue: 'Thương hiệu dược phẩm' })}
        </h2>
        <Link
          to={ROUTE_PATHS.PRODUCTS}
          className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#0B5FFF] transition hover:text-[#0847C4]"
        >
          {t('publicHome.brands.viewAll', { defaultValue: 'Xem tất cả' })}
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {displayBrands.map((item) => (
          <Link
            key={item.id}
            to={`${ROUTE_PATHS.PRODUCTS}?brandId=${encodeURIComponent(item.id)}`}
            className="group flex h-[92px] items-center justify-center rounded-[12px] border border-[#D6E6FF] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5FFF] hover:shadow-md"
          >
            {/* @ts-expect-error - Assuming API might have logo or image field in future */}
            {(item as any).logo || (item as any).image ? (
              // @ts-expect-error
              <img src={(item as any).logo || (item as any).image} alt={item.name} className="max-h-full max-w-full object-contain grayscale transition-all group-hover:grayscale-0" />
            ) : (
              <span className="text-center font-bold text-[#0F172A] group-hover:text-[#0B5FFF] line-clamp-2">
                {item.name}
              </span>
            )}
          </Link>
        ))}

        {loading && Array.from({ length: 6 }).map((_, idx) => (
          <div key={`skeleton-brand-${idx}`} className="h-24 rounded-[18px] border border-[#E2E8F0] bg-slate-50 animate-pulse" />
        ))}

        {error && displayBrands.length === 0 && (
          <div className="col-span-full rounded-[18px] border border-red-100 bg-red-50 p-6 text-center">
            <h3 className="text-base font-bold text-red-600">
              {t('publicHome.brands.loadError', { defaultValue: 'Không tải được thương hiệu' })}
            </h3>
            <p className="mt-1 text-sm text-red-500">
              {t('publicHome.states.tryLater', { defaultValue: 'Vui lòng thử lại sau.' })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default BrandSection;
