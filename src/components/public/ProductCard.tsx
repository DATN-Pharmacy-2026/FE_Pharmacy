import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import type { Product } from '@services/catalog/catalog.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getProductImageUrl } from '@services/catalog/catalog.utils';
import { availabilityService } from '@services/public/availability.service';
import { getStockStatusDisplay } from '@services/public/inventory-ux.service';
import { usePublicSession } from '@stores/public-session.store';
import ProductImage from './ProductImage';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  adding?: boolean;
  variant?: 'default' | 'compact';
  badge?: React.ReactNode;
}

const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  onAddToCart, 
  adding = false,
  variant = 'default',
  badge
}) => {
  const { t } = useTranslation(['public', 'common']);
  const { selectedBranchId } = usePublicSession();
  const [availableQty, setAvailableQty] = useState<number | null>(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  if (product.status !== 'ACTIVE') {
    return null;
  }

  // Extract prices safely
  // @ts-expect-error - Assuming salePrice might exist in product API
  const salePrice = product.salePrice ? Number(product.salePrice) : null;
  const basePrice = product.basePrice ? Number(product.basePrice) : null;
  const priceToDisplay = salePrice && basePrice && salePrice < basePrice ? salePrice : basePrice;
  const oldPriceToDisplay = salePrice && basePrice && salePrice < basePrice ? basePrice : null;

  // @ts-expect-error - Assuming unit might exist in product API
  const unit = product.unit || '';
  
  const isCompact = variant === 'compact';
  const stockDisplay = availableQty === null ? null : getStockStatusDisplay(availableQty);
  const isOutOfStock = availableQty !== null && availableQty <= 0;

  useEffect(() => {
    if (!selectedBranchId) {
      setAvailableQty(null);
      return;
    }

    let active = true;
    const run = async () => {
      try {
        setIsCheckingAvailability(true);
        const result = await availabilityService.availabilityFor(product.id, selectedBranchId, 1);
        if (active) {
          setAvailableQty(Number(result.availableQty ?? 0));
        }
      } catch {
        if (active) {
          setAvailableQty(null);
        }
      } finally {
        if (active) {
          setIsCheckingAvailability(false);
        }
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [product.id, selectedBranchId]);

  return (
    <article 
      className={`group flex flex-col overflow-hidden rounded-[20px] border border-[#D6E6FF] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:border-[#0B5FFF] h-full`}
      data-testid={`product-card-${product.id}`}
    >
      <Link 
        to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', product.id)} 
        className={`relative block w-full bg-[#F5F9FF] aspect-[4/3] pt-10`}
      >
        {badge && (
          <div className="absolute left-3 top-3 z-10">
            {badge}
          </div>
        )}
        <ProductImage
          src={getProductImageUrl(product) || undefined}
          alt={product.name}
          loading="lazy"
          className="absolute inset-0 h-full w-full p-4"
          imageClassName="object-contain"
        />
        
        {/* Discount Badge if salePrice exists */}
        {salePrice && basePrice && salePrice < basePrice && (
          <div className="absolute left-3 top-3 rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white shadow-sm">
            -{Math.round((1 - salePrice / basePrice) * 100)}%
          </div>
        )}
      </Link>

      <div className={`flex flex-1 flex-col p-3 md:p-4`}>
        <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', product.id)} className="flex-1">
          <h3 className="line-clamp-2 text-sm font-semibold text-[#0F172A] leading-snug group-hover:text-[#0B5FFF]" title={product.name}>
            {product.name}
          </h3>
          
          <div className="mt-1 flex items-center min-h-[1.25rem]">
            {unit && (
              <span className="text-xs font-medium text-[#64748B] bg-slate-100 px-2 py-0.5 rounded-md">
                {unit}
              </span>
            )}
            {!unit && product.activeIngredient && (
              <span className="line-clamp-1 text-xs text-[#64748B]">
                {product.activeIngredient}
              </span>
            )}
          </div>
        </Link>

        <div className="mt-3 flex flex-col justify-end">
          <div className="mb-2 min-h-[1.25rem]">
            <span
              className={`text-xs font-semibold ${
                stockDisplay?.tone === 'danger'
                  ? 'text-[#DC2626]'
                  : stockDisplay?.tone === 'warning'
                    ? 'text-[#D97706]'
                    : 'text-[#15803D]'
              }`}
            >
              {selectedBranchId
                ? isCheckingAvailability
                  ? 'Đang kiểm tra tồn kho...'
                  : stockDisplay?.text || 'Không thể tải tồn kho'
                : ''}
            </span>
          </div>

          <div className="mb-3 flex items-end gap-2 flex-wrap min-h-[2rem]">
            {priceToDisplay ? (
              <>
                <span className="text-base md:text-lg font-bold text-[#0B5FFF]">
                  {formatCurrencyVnd(priceToDisplay)}
                </span>
                {oldPriceToDisplay && (
                  <span className="text-xs font-medium text-slate-400 line-through pb-1">
                    {formatCurrencyVnd(oldPriceToDisplay)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-base font-bold text-[#0F172A]">
                {t('publicHome.product.contactForPrice', { defaultValue: 'Liên hệ' })}
              </span>
            )}
          </div>

          <button
            data-testid={`add-to-cart-${product.id}`}
            onClick={() => onAddToCart(product)}
            disabled={adding || !priceToDisplay || isOutOfStock}
            className={`flex w-full h-9 items-center justify-center gap-2 rounded-full text-sm font-bold transition-all ${
              adding || !priceToDisplay || isOutOfStock
                ? 'cursor-not-allowed !bg-slate-100 !text-slate-400'
                : '!bg-[#0B5FFF] !text-white shadow-sm hover:!bg-[#0847C4] hover:shadow-md'
            }`}
          >
            {adding ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
            ) : (
              <ShoppingCart size={18} />
            )}
            <span>
              {adding 
                ? t('publicHome.actions.adding', { defaultValue: 'Đang thêm...' })
                : t('publicHome.product.addToCart', { defaultValue: 'Thêm vào giỏ' })}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
