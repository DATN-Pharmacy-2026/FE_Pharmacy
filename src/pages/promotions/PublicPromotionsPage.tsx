import React, { useEffect, useState } from 'react';
import { AppCard, EmptyState, LoadingState } from '@components/common';
import { couponApi } from '@services/commerce/commerce.api';
import type { Coupon } from '@services/commerce/commerce.types';
import { useSeo } from '@hooks/useSeo';

const PublicPromotionsPage: React.FC = () => {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  useSeo('Khuyen mai va voucher | PharmPlus', 'Cap nhat chuong trinh giam gia va ma voucher moi nhat.');

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        const res = await couponApi.list({ page: 1, limit: 50 });
        setItems(res.items || []);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  return (
    <div data-testid="public-promotions-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Khuyen mai & Voucher</h1>
      {loading ? (
        <LoadingState message="Dang tai chuong trinh khuyen mai..." />
      ) : items.length === 0 ? (
        <EmptyState title="Chua co khuyen mai" description="Voucher se duoc cap nhat theo chuong trinh." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <AppCard key={item.id} className="glass-card lift-card rounded-2xl">
              <p className="text-sm text-slate-500">Ma voucher</p>
              <p data-testid="public-voucher-code" className="text-lg font-bold">{item.code}</p>
              <p className="mt-1 text-sm text-slate-600">Loai: {item.discountType || '-'} | Gia tri: {item.discountValue || 0}</p>
              <p className="mt-1 text-xs text-slate-500">{item.isActive ? 'Dang ap dung' : 'Tam ngung'}</p>
            </AppCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default PublicPromotionsPage;
