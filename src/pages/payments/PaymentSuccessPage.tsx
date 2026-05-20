import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppButton, AppCard } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentFlowService } from '@services/public/payment-flow.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const PaymentSuccessPage: React.FC = () => {
  useSeo('Thanh toan thanh cong | PharmPlus', 'Thanh toan don hang da thanh cong.');
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';

  useEffect(() => {
    if (orderId) {
      paymentFlowService.markPaid(orderId);
      userNotificationService.push({
        title: 'Thanh toan thanh cong',
        message: `Thanh toan cho don ${orderId} da thanh cong.`,
        type: 'PAYMENT',
      });
    }
  }, [orderId]);

  return (
    <div data-testid="payment-success-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Thanh toan thanh cong</h1>
      <AppCard>
        <p className="text-sm text-slate-600">Don hang da duoc xac nhan thanh toan.</p>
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
