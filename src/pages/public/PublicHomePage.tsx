import React, { useEffect, useState, useRef } from 'react';
import { AxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { useSeo } from '@hooks/useSeo';
import type { Product } from '@services/catalog/catalog.types';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';
import { usePublicHomeData } from './hooks/usePublicHomeData';
import { homeHeroSlides } from './config/homeHeroSlides';

import HeroSection from '@components/public/home/HeroSection';
import QuickActionsSection from '@components/public/home/QuickActionsSection';
import CategorySection from '@components/public/home/CategorySection';

import FeaturedProductsSection from '@components/public/home/FeaturedProductsSection';
import BestSellerProductsSection from '@components/public/home/BestSellerProductsSection';
import BrandSection from '@components/public/home/BrandSection';

const PublicHomePage: React.FC = () => {
  const toast = useToast();
  const { t } = useTranslation(['public', 'common']);
  const { setCartFromResponse } = useCartState();
  const addingProductIds = useRef(new Set<string>());
  const [addingId, setAddingId] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  const {
    categories,
    categoriesLoading,
    categoriesError,
    brands,
    brandsLoading,
    brandsError,
    featuredProducts,
    featuredProductsLoading,
    featuredProductsError,
    bestSellerProducts,
    bestSellerProductsLoading,
    bestSellerProductsError,
  } = usePublicHomeData();

  useSeo(
    t('publicHome.seoTitle', { defaultValue: 'Nhà thuốc trực tuyến | PharmPlus' }),
    t('publicHome.seoDescription', { defaultValue: 'Tìm kiếm thuốc, kiểm tra chi nhánh gần bạn và đặt mua nhanh.' })
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % homeHeroSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const onAddToCart = async (product: Product) => {
    if (addingProductIds.current.has(product.id)) return;

    try {
      addingProductIds.current.add(product.id);
      setAddingId(product.id);
      const updatedCart = await cartApi.addItem(product.id, 1);
      setCartFromResponse(updatedCart);
      toast.push(t('publicHome.messages.addCartSuccess', { defaultValue: 'Đã thêm sản phẩm vào giỏ.' }), 'success');
    } catch (error) {
      const apiMessage = error instanceof AxiosError ? error.response?.data?.message : null;
      const detail = Array.isArray(apiMessage) ? apiMessage[0] : apiMessage;
      toast.push(
        detail
          ? t('publicHome.messages.addCartFailedWithReason', { defaultValue: 'Không thể thêm vào giỏ: {{reason}}', reason: String(detail) })
          : t('publicHome.messages.addCartFailed', { defaultValue: 'Không thể thêm vào giỏ hàng.' }),
        'error'
      );
    } finally {
      addingProductIds.current.delete(product.id);
      setAddingId(null);
    }
  };

  return (
    <div data-testid="public-home-page" className="public-home">
      <HeroSection currentIndex={heroIndex} onSelectSlide={setHeroIndex} />
      
      <QuickActionsSection />

      <CategorySection categories={categories} loading={categoriesLoading} error={categoriesError} />
      

      <FeaturedProductsSection
        products={featuredProducts}
        loading={featuredProductsLoading}
        error={featuredProductsError}
        onAddToCart={onAddToCart}
        addingId={addingId}
      />

      <BestSellerProductsSection
        products={bestSellerProducts}
        loading={bestSellerProductsLoading}
        error={bestSellerProductsError}
        onAddToCart={onAddToCart}
        addingId={addingId}
      />

      <BrandSection brands={brands} loading={brandsLoading} error={brandsError} />
    </div>
  );
};

export default PublicHomePage;
