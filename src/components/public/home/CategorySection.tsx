import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Baby,
  ArrowRight,
  ChevronRight,
  HeartPulse,
  Leaf,
  Pill,
  Sparkles,
  Stethoscope,
  Tablets,
} from 'lucide-react';

import { ROUTE_PATHS } from '@routes/route-paths';
import type { Category } from '@services/catalog/catalog.types';

interface CategorySectionProps {
  categories: Category[];
  loading: boolean;
  error: boolean;
}

const CATEGORY_LIMIT = 6;

type CategoryWithOptionalFields = Category & {
  image?: string | null;
  imageUrl?: string | null;
  icon?: string | null;
  productCount?: number | null;
};

const getFallbackIcon = (name: string) => {
  const normalized = name.toLowerCase();

  if (normalized.includes('thuốc') || normalized.includes('dược')) {
    return <Pill className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (normalized.includes('tim') || normalized.includes('huyết')) {
    return <HeartPulse className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (normalized.includes('mẹ') || normalized.includes('bé') || normalized.includes('trẻ')) {
    return <Baby className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (
    normalized.includes('vitamin') ||
    normalized.includes('dinh dưỡng') ||
    normalized.includes('thực phẩm')
  ) {
    return <Tablets className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (
    normalized.includes('thiết bị') ||
    normalized.includes('dụng cụ') ||
    normalized.includes('medical') ||
    normalized.includes('equipment')
  ) {
    return <Stethoscope className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (
    normalized.includes('chăm sóc') ||
    normalized.includes('cá nhân') ||
    normalized.includes('cosmetic') ||
    normalized.includes('cosmetics')
  ) {
    return <Sparkles className="h-5 w-5" strokeWidth={1.8} />;
  }

  if (normalized.includes('sức khỏe') || normalized.includes('health')) {
    return <Leaf className="h-5 w-5" strokeWidth={1.8} />;
  }

  return <Activity className="h-5 w-5" strokeWidth={1.8} />;
};

const getCategoryImage = (item: Category) => {
  const category = item as CategoryWithOptionalFields;

  return category.image || category.imageUrl || category.icon || null;
};

const getProductCount = (item: Category) => {
  const category = item as CategoryWithOptionalFields;

  return typeof category.productCount === 'number' ? category.productCount : null;
};

const CategorySection: React.FC<CategorySectionProps> = ({ categories, loading, error }) => {
  const { t } = useTranslation(['public']);

  if (!loading && !error && categories.length === 0) {
    return null;
  }

  const displayCategories = categories.slice(0, CATEGORY_LIMIT);

  const desktopGridClass =
    displayCategories.length <= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-6';

  return (
    <section id="categories" className="mx-auto mb-8 w-full max-w-[1200px] px-4 md:px-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#0F172A]">
          {t('publicHome.categories.title', {
            defaultValue: 'Danh mục nhanh',
          })}
        </h2>

        <Link
          to={ROUTE_PATHS.PUBLIC_CATEGORIES}
          className="group flex items-center gap-1 text-sm font-semibold text-[#0B5FFF] hover:text-[#0847C4]"
        >
          {t('publicHome.categories.viewAll', {
            defaultValue: 'Xem tất cả',
          })}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${desktopGridClass}`}>
        {loading &&
          Array.from({ length: CATEGORY_LIMIT }).map((_, idx) => (
            <div
              key={idx}
              className="flex h-[92px] flex-col items-center justify-center rounded-[12px] border border-[#D6E6FF] bg-white px-3 py-3 text-center shadow-sm"
            >
              <div className="mb-2 h-8 w-8 animate-pulse rounded-full bg-[#EAF3FF]" />
              <div className="mb-1.5 h-3 w-20 animate-pulse rounded bg-slate-100" />
              <div className="h-2.5 w-14 animate-pulse rounded bg-slate-100" />
            </div>
          ))}

        {!loading &&
          displayCategories.map((item) => {
            const image = getCategoryImage(item);
            const productCount = getProductCount(item);

            return (
              <Link
                key={item.id}
                data-testid="home-featured-categories"
                to={`${ROUTE_PATHS.PRODUCTS}?categoryId=${encodeURIComponent(item.id)}`}
                className="group flex h-[92px] flex-col items-center justify-center rounded-[12px] border border-[#D6E6FF] bg-white px-3 py-3 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5FFF] hover:shadow-md"
              >
                <span className="mb-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F8FF] text-[#0B5FFF] transition-all duration-200 group-hover:bg-[#EAF3FF]">
                  {image ? (
                    <img
                      src={image}
                      alt={item.name}
                      className="h-5 w-5 object-contain"
                      loading="lazy"
                    />
                  ) : (
                    getFallbackIcon(item.name)
                  )}
                </span>

                <span className="line-clamp-2 min-h-[28px] text-[13px] font-bold leading-[14px] text-[#0F172A]">
                  {item.name}
                </span>

                {productCount !== null && (
                  <span className="mt-0.5 text-[10px] font-medium leading-none text-[#64748B]">
                    {t('publicHome.categories.productCount', {
                      count: productCount,
                      defaultValue: '{{count}} sản phẩm',
                    })}
                  </span>
                )}
              </Link>
            );
          })}

        {!loading && error && displayCategories.length === 0 && (
          <div className="col-span-full rounded-[14px] border border-red-100 bg-red-50 p-5 text-center">
            <h3 className="text-sm font-bold text-red-600">
              {t('publicHome.categories.loadError', {
                defaultValue: 'Không tải được danh mục',
              })}
            </h3>
            <p className="mt-1 text-xs text-red-500">
              {t('publicHome.states.tryLater', {
                defaultValue: 'Vui lòng thử lại sau.',
              })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default CategorySection;