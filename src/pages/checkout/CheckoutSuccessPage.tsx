import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from 'antd';
import { CheckCircleFilled } from '@ant-design/icons';
import { AppTable, ErrorState, LoadingState, StatusBadge, type AppTableColumn } from '@components/common';
import AccountNav from '@components/public/AccountNav';
import { useSeo } from '@hooks/useSeo';
import { ROUTE_PATHS } from '@routes/route-paths';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order, OrderItem } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';

const statusBadgeMapping = {
  pending: { label: 'Chờ xử lý', variant: 'warning' as const },
  confirmed: { label: 'Đã xác nhận', variant: 'info' as const },
  processing: { label: 'Đang xử lý', variant: 'info' as const },
  shipping: { label: 'Đang giao', variant: 'info' as const },
  completed: { label: 'Hoàn tất', variant: 'success' as const },
  cancelled: { label: 'Đã hủy', variant: 'secondary' as const },
  canceled: { label: 'Đã hủy', variant: 'secondary' as const },
  paid: { label: 'Đã thanh toán', variant: 'success' as const },
  failed: { label: 'Thanh toán thất bại', variant: 'destructive' as const },
};

const formatPaymentMethod = (value?: string | null) => {
  const method = (value || '').toUpperCase();
  if (!method) return '-';
  if (method === 'COD' || method === 'CASH_ON_DELIVERY') return 'Thanh toán khi nhận hàng';
  if (method === 'MOMO') return 'MoMo';
  if (method === 'VNPAY') return 'VNPAY';
  if (method === 'ZALOPAY') return 'ZaloPay';
  if (method === 'MOCK') return 'Mock';
  return getStatusLabel(value);
};

const CheckoutSuccessPage: React.FC = () => {
  useSeo('Đặt hàng thành công | PharmPlus', 'Thông tin đơn hàng vừa đặt thành công tại PharmPlus.');
  const { orderNo = '' } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        let data: Order;
        try {
          data = await orderApi.detailByOrderNo(orderNo);
        } catch {
          data = await orderApi.detail(orderNo);
        }
        setOrder(data);
        setError(null);
      } catch {
        setError('Không tải được đơn hàng vừa tạo.');
      } finally {
        setIsLoading(false);
      }
    };

    if (orderNo) {
      void load();
    } else {
      setIsLoading(false);
      setError('Thiếu mã đơn hàng.');
    }
  }, [orderNo]);

  if (isLoading) return <LoadingState message="Đang tải thông tin đơn hàng..." />;

  if (error || !order) {
    return (
      <ErrorState
        title="Đặt hàng thành công"
        message={error || 'Không tìm thấy đơn hàng.'}
        retry={() => navigate(ROUTE_PATHS.MY_ORDERS)}
      />
    );
  }

  const columns: AppTableColumn<OrderItem>[] = [
    { header: 'Sản phẩm', cell: (item) => item.productName || item.productId },
    { header: 'SL', headerClassName: 'w-20 text-center', cellClassName: 'text-center', cell: (item) => item.quantity },
    { header: 'Đơn giá', headerClassName: 'text-right', cellClassName: 'text-right', cell: (item) => formatCurrencyVnd(item.unitPrice) },
    { header: 'Thành tiền', headerClassName: 'text-right', cellClassName: 'text-right', cell: (item) => formatCurrencyVnd(item.lineTotal ?? item.unitPrice * item.quantity) },
  ];

  return (
    <div className="public-account-layout">
      <AccountNav />
      <div className="public-account-content">
        <div className="space-y-6 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <div className="rounded-2xl bg-emerald-50 p-6 text-emerald-900">
            <div className="mb-3 flex items-center gap-3 text-2xl font-semibold">
              <CheckCircleFilled />
              <span>Đặt hàng thành công</span>
            </div>
            <p className="text-sm">Đơn hàng của bạn đã được tạo thành công và đang chờ xử lý.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">Mã đơn hàng</div>
              <div className="mt-2 font-semibold text-slate-900">{order.orderNo || order.code || order.id}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">Trạng thái đơn</div>
              <div className="mt-2">
                <StatusBadge status={order.status || 'pending'} mapping={statusBadgeMapping} />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">Tổng tiền</div>
              <div className="mt-2 font-semibold text-slate-900">{formatCurrencyVnd(order.totalAmount || 0)}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">Phương thức thanh toán</div>
              <div className="mt-2 font-semibold text-slate-900">{formatPaymentMethod(order.paymentMethod)}</div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm">
            <AppTable<OrderItem>
              tableTestId="checkout-success-order-items"
              columns={columns}
              data={order.items || []}
              rowKey={(item) => item.id}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', order.id)}>
              <Button type="primary" size="large">Xem đơn hàng</Button>
            </Link>
            <Link to={ROUTE_PATHS.PRODUCTS}>
              <Button size="large">Tiếp tục mua sắm</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccessPage;
