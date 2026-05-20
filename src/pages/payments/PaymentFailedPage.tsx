import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentFlowService } from '@services/public/payment-flow.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentFailedPage: React.FC = () => {
  useSeo('Thanh toan that bai | PharmPlus', 'Giao dich thanh toan chua thanh cong, ban co the thu lai.');
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';

  useEffect(() => {
    if (orderId) {
      paymentFlowService.markFailed(orderId);
      userNotificationService.push({
        title: 'Thanh toan that bai',
        message: `Thanh toan cho don ${orderId} that bai. Ban co the thu lai.`,
        type: 'PAYMENT',
      });
    }
  }, [orderId]);

  return (
    <div data-testid="payment-failed-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Thanh toan that bai</h1>
      <AppCard>
        <p className="text-sm text-slate-600">Giao dich chua thanh cong. Ban co the thu lai.</p>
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
