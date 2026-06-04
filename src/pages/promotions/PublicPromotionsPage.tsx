import React, { useEffect, useState } from 'react';
import { AppCard, EmptyState, LoadingState } from '@components/common';
import { couponApi } from '@services/commerce/commerce.api';
import type { Coupon } from '@services/commerce/commerce.types';
import { useSeo } from '@hooks/useSeo';

const PublicPromotionsPage: React.FC = () => {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  useSeo('Khuyến mãi va voucher | PharmPlus', 'Cập nhật chương trình giảm giá và mã voucher mới nhất.');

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
      <h1 className="text-2xl font-bold">Khuyến mãi & Voucher</h1>
      {loading ? (
        <LoadingState message="Đang tải chương trình khuyến mãi..." />
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có khuyến mãi" description="Voucher sẽ được cập nhật theo chương trình." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <AppCard key={item.id} className="glass-card lift-card rounded-2xl">
              <p className="text-sm text-slate-500">Mã voucher</p>
              <p data-testid="public-voucher-code" className="text-lg font-bold">{item.code}</p>
              <p className="mt-1 text-sm text-slate-600">Loai: {item.discountType || '-'} | Gia tri: {item.discountValue || 0}</p>
              <p className="mt-1 text-xs text-slate-500">{item.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}</p>
            </AppCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default PublicPromotionsPage;
