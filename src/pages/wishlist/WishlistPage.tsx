import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, AppCard, EmptyState } from '@components/common';
import { wishlistService } from '@services/public/wishlist.service';
import { catalogService } from '@services/catalog/catalog.service';
import type { Product } from '@services/catalog/catalog.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { cartApi } from '@services/commerce/commerce.api';
import { formatCurrencyVnd } from '@utils/formatters';
import { useCartState } from '@stores/cart.store';
import { useSeo } from '@hooks/useSeo';
import AccountNav from '@components/public/AccountNav';
import { useTranslation } from 'react-i18next';

const WishlistPage: React.FC = () => {
  const { t } = useTranslation(['public', 'common']);
  useSeo(t('publicWishlist.seoTitle'), t('publicWishlist.seoDescription'));
  const [items, setItems] = useState<Product[]>([]);
  const { setCartFromResponse } = useCartState();

  const load = async () => {
    const ids = wishlistService.list();
    if (!ids.length) {
      setItems([]);
      return;
    }
    const all = await catalogService.getProducts({ page: 1, limit: 100 });
    setItems(all.items.filter((item) => ids.includes(item.id)));
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div data-testid='wishlist-page' className='public-account-layout'>
      <AccountNav />
      <div className='public-account-content space-y-4'>
        <h1 className='text-2xl font-bold'>{t('publicWishlist.title')}</h1>
        {items.length === 0 ? (
          <EmptyState title={t('publicWishlist.emptyTitle')} description={t('publicWishlist.emptyDescription')} />
        ) : (
          <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {items.map((item) => (
              <AppCard key={item.id}>
                <p className='font-semibold'>{item.name}</p>
                <p className='text-sm text-slate-600'>{formatCurrencyVnd(item.basePrice)}</p>
                <div className='mt-3 flex gap-2'>
                  <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                    <AppButton variant='outline'>{t('publicWishlist.actions.view')}</AppButton>
                  </Link>
                  <AppButton
                    onClick={async () => {
                      const updatedCart = await cartApi.addItem(item.id, 1);
                      setCartFromResponse(updatedCart);
                    }}
                  >
                    {t('publicWishlist.actions.addToCart')}
                  </AppButton>
                  <button className='text-sm text-red-600' onClick={() => { wishlistService.remove(item.id); void load(); }}>
                    {t('publicWishlist.actions.remove')}
                  </button>
                </div>
              </AppCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
