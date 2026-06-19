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
import { Input, Select, Button } from 'antd';
import { SearchOutlined, ShoppingOutlined, HeartFilled } from '@ant-design/icons';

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
    const all = await catalogService.getProducts({ page: 1, limit: 100, status: 'ACTIVE' });
    setItems(all.items.filter((item) => ids.includes(item.id) && item.status === 'ACTIVE'));
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div data-testid='wishlist-page' className='public-account-layout'>
      <AccountNav />
      <div style={{ flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 32, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, color: '#1f2937' }}>{t('publicWishlist.title')}</h1>
        <p style={{ color: '#6b7280', marginBottom: 24 }}>Lưu lại các sản phẩm bạn quan tâm để mua nhanh hơn.</p>

        <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
          <Input 
            size="large" 
            placeholder="Tìm trong danh sách yêu thích" 
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} 
            style={{ flex: 1 }}
          />
          <Select size="large" defaultValue="newest" style={{ width: 200 }}>
            <Select.Option value="newest">Sắp xếp: Mới nhất</Select.Option>
            <Select.Option value="oldest">Sắp xếp: Cũ nhất</Select.Option>
          </Select>
          <Select size="large" defaultValue="all" style={{ width: 200 }}>
            <Select.Option value="all">Danh mục: Tất cả</Select.Option>
          </Select>
        </div>

        {items.length === 0 ? (
          <div style={{ border: '1px solid #f0f0f0', borderRadius: 12, padding: '48px 24px', textAlign: 'center', backgroundColor: '#fafafa' }}>
            <div style={{ width: 160, height: 160, margin: '0 auto 24px', backgroundColor: '#f0f5ff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               {/* Placeholder for the illustration since no image is provided */}
               <HeartFilled style={{ fontSize: 64, color: '#1677ff' }} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Chưa có sản phẩm yêu thích</h2>
            <p style={{ color: '#595959', marginBottom: 24 }}>Hãy thêm thuốc và sản phẩm bạn quan tâm<br />từ trang chi tiết sản phẩm.</p>
            <Link to={ROUTE_PATHS.PRODUCTS}>
              <Button type="primary" size="large" icon={<ShoppingOutlined />} style={{ borderRadius: 8, fontWeight: 600, height: 48, padding: '0 32px' }}>
                Khám phá sản phẩm
              </Button>
            </Link>
            <div style={{ marginTop: 24 }}>
              <Button type="link" style={{ fontWeight: 600, fontSize: 15 }}>
                Xem khuyến mãi hôm nay &gt;
              </Button>
            </div>
          </div>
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
