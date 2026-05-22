import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentApi } from '@services/commerce/commerce.api';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentSuccessPage: React.FC = () => {
  useSeo('Thanh toan thanh cong | PharmPlus', 'Thanh toan don hang da thanh cong.');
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
            title: 'Thanh toan thanh cong',
            message: `Thanh toan cho don ${orderId} da thanh cong.`,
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
      <h1 className="text-2xl font-bold">Thanh toan thanh cong</h1>
      <AppCard>
        {viewStatus === 'LOADING' && <p className="text-sm text-slate-600">Dang xac minh thanh toan...</p>}
        {viewStatus === 'PAID' && <p className="text-sm text-emerald-700">Don hang da duoc xac nhan thanh toan.</p>}
        {viewStatus === 'PENDING' && <p className="text-sm text-amber-700">Dang xac minh thanh toan. Vui long kiem tra lai sau it phut.</p>}
        {viewStatus === 'FAILED' && <p className="text-sm text-rose-700">Thanh toan chua thanh cong theo backend. Vui long thu lai.</p>}
        {viewStatus === 'UNKNOWN' && <p className="text-sm text-slate-600">Khong xac minh duoc trang thai thanh toan. Vui long kiem tra trong don hang.</p>}
        {orderId && <p className="mt-2 text-sm">Ma don: {orderId}</p>}
        <div className="mt-4 flex gap-2">
          <Link to={ROUTE_PATHS.MY_ORDERS}><AppButton>Xem don hang</AppButton></Link>
          {orderId && <Link to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', orderId)}><AppButton variant="outline">Chi tiet don</AppButton></Link>}
        </div>
      </AppCard>
    </div>
  );
};

export default PaymentSuccessPage;
