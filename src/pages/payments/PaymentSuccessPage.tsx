import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentApi } from '@services/commerce/commerce.api';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentSuccessPage: React.FC = () => {
  useSeo('Thanh toán thanh cong | PharmPlus', 'Thanh toán đơn hàng da thanh cong.');
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';
  const [viewStatus, setViewStatus] = useState<'LOADING' | 'PAID' | 'PENDING' | 'FAILED' | 'UNKNOWN'>('LOADING');

  useEffect(() => {
    if (!orderId) {
      setViewStatus('UNKNOWN');
      return;
    }
    void (async () => {
      try {
        const payments = await paymentApi.listByOrder(orderId);
        const hasPaid = payments.some((payment) => (payment.status || '').toUpperCase() === 'PAID');
        const hasFailed = payments.some((payment) => ['FAILED', 'CANCELED', 'CANCELLED'].includes((payment.status || '').toUpperCase()));
        const hasPending = payments.some((payment) => ['PENDING', 'INITIATED', 'PROCESSING'].includes((payment.status || '').toUpperCase()));
        if (hasPaid) setViewStatus('PAID');
        else if (hasFailed) setViewStatus('FAILED');
        else if (hasPending) setViewStatus('PENDING');
        else setViewStatus('UNKNOWN');
        if (hasPaid) {
          userNotificationService.push({
            title: 'Thanh toán thanh cong',
            message: `Thanh toán cho don ${orderId} da thanh cong.`,
            type: 'PAYMENT',
          });
        }
      } catch {
        setViewStatus('UNKNOWN');
      }
    })();
  }, [orderId]);

  return (
    <div data-testid="payment-success-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Thanh toán thanh cong</h1>
      <AppCard>
        {viewStatus === 'LOADING' && <p className="text-sm text-slate-600">Đang xác minh thanh toán...</p>}
        {viewStatus === 'PAID' && <p className="text-sm text-emerald-700">Đơn hàng đã được xác nhận thanh toán.</p>}
        {viewStatus === 'PENDING' && <p className="text-sm text-amber-700">Đang xác minh thanh toán. Vui lòng kiểm tra lại sau ít phút.</p>}
        {viewStatus === 'FAILED' && <p className="text-sm text-rose-700">Thanh toán chua thanh cong theo backend. Vui long thu lai.</p>}
        {viewStatus === 'UNKNOWN' && <p className="text-sm text-slate-600">Không xác minh được trạng thái thanh toán. Vui lòng kiểm tra trong đơn hàng.</p>}
        {orderId && <p className="mt-2 text-sm">Mã đơn: {orderId}</p>}
        <div className="mt-4 flex gap-2">
          <Link to={ROUTE_PATHS.MY_ORDERS}><AppButton>Xem đơn hàng</AppButton></Link>
          {orderId && <Link to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', orderId)}><AppButton variant="outline">Chi tiết don</AppButton></Link>}
        </div>
      </AppCard>
    </div>
  );
};

export default PaymentSuccessPage;
