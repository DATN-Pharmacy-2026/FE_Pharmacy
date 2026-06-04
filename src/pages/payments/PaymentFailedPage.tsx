import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentApi } from '@services/commerce/commerce.api';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentFailedPage: React.FC = () => {
  useSeo('Thanh toán that bai | PharmPlus', 'Giao dịch thanh toán chưa thành công, bạn có thể thử lại.');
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
            title: 'Thanh toán that bai',
            message: `Thanh toán cho don ${orderId} thất bại. Bạn có thể thử lại.`,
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
      <h1 className="text-2xl font-bold">Thanh toán that bai</h1>
      <AppCard>
        {viewStatus === 'LOADING' && <p className="text-sm text-slate-600">Đang xác minh thanh toán...</p>}
        {viewStatus === 'FAILED' && <p className="text-sm text-rose-700">Giao dịch chưa thành công. Bạn có thể thử lại.</p>}
        {viewStatus === 'PAID' && <p className="text-sm text-emerald-700">Backend đã ghi nhận thanh toán thành công. Vui lòng xem chi tiết đơn hàng.</p>}
        {viewStatus === 'PENDING' && <p className="text-sm text-amber-700">Đang xác minh thanh toán. Vui lòng kiểm tra lại sau.</p>}
        {viewStatus === 'UNKNOWN' && <p className="text-sm text-slate-600">Không xác minh được trạng thái thanh toán hiện tại.</p>}
        {orderId && <p className="mt-2 text-sm">Mã đơn: {orderId}</p>}
        <div className="mt-4 flex gap-2">
          {orderId && <Link to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', orderId)}><AppButton>Thu lai thanh toan</AppButton></Link>}
          <Link to={ROUTE_PATHS.MY_ORDERS}><AppButton variant="outline">Ve danh sach don</AppButton></Link>
        </div>
      </AppCard>
    </div>
  );
};

export default PaymentFailedPage;
