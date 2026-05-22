import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentApi } from '@services/commerce/commerce.api';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentFailedPage: React.FC = () => {
  useSeo('Thanh toan that bai | PharmPlus', 'Giao dich thanh toan chua thanh cong, ban co the thu lai.');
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
        const hasFailed = payments.some((payment) => (payment.status || '').toUpperCase() === 'FAILED');
        const hasPending = payments.some((payment) => ['PENDING', 'INITIATED', 'PROCESSING'].includes((payment.status || '').toUpperCase()));
        if (hasPaid) setViewStatus('PAID');
        else if (hasFailed) setViewStatus('FAILED');
        else if (hasPending) setViewStatus('PENDING');
        else setViewStatus('UNKNOWN');
        if (hasFailed) {
          userNotificationService.push({
            title: 'Thanh toan that bai',
            message: `Thanh toan cho don ${orderId} that bai. Ban co the thu lai.`,
            type: 'PAYMENT',
          });
        }
      } catch {
        setViewStatus('UNKNOWN');
      }
    })();
  }, [orderId]);

  return (
    <div data-testid="payment-failed-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Thanh toan that bai</h1>
      <AppCard>
        {viewStatus === 'LOADING' && <p className="text-sm text-slate-600">Dang xac minh thanh toan...</p>}
        {viewStatus === 'FAILED' && <p className="text-sm text-rose-700">Giao dich chua thanh cong. Ban co the thu lai.</p>}
        {viewStatus === 'PAID' && <p className="text-sm text-emerald-700">Backend da ghi nhan thanh toan thanh cong. Vui long xem chi tiet don hang.</p>}
        {viewStatus === 'PENDING' && <p className="text-sm text-amber-700">Dang xac minh thanh toan. Vui long kiem tra lai sau.</p>}
        {viewStatus === 'UNKNOWN' && <p className="text-sm text-slate-600">Khong xac minh duoc trang thai thanh toan hien tai.</p>}
        {orderId && <p className="mt-2 text-sm">Ma don: {orderId}</p>}
        <div className="mt-4 flex gap-2">
          {orderId && <Link to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', orderId)}><AppButton>Thu lai thanh toan</AppButton></Link>}
          <Link to={ROUTE_PATHS.MY_ORDERS}><AppButton variant="outline">Ve danh sach don</AppButton></Link>
        </div>
      </AppCard>
    </div>
  );
};

export default PaymentFailedPage;
