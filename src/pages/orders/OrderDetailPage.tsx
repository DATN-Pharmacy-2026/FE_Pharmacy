import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import {
  AppButton,
  AppCard,
  AppPageHeader,
  AppTable,
  ErrorState,
  LoadingState,
  type AppTableColumn,
} from '@components/common';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order, OrderItem } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';

const OrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const location = useLocation();
  const isPublicOrders = location.pathname.startsWith('/my-orders');
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setIsLoading(true);
      const data = await orderApi.detail(id);
      setOrder(data);
      setError(null);
    } catch {
      setError('Không tải được chi tiết đơn hàng.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (isLoading) return <LoadingState />;
  if (error || !order) {
    return (
      <ErrorState
        title="Lỗi chi tiết đơn hàng"
        message={error || 'Không tìm thấy đơn hàng.'}
        retry={load}
      />
    );
  }

  const columns: AppTableColumn<OrderItem>[] = [
    { header: 'Sản phẩm', cell: (i) => i.productName || i.productId },
    { header: 'SKU', cell: (i) => i.sku || '-' },
    { header: 'SL', cell: (i) => i.quantity },
    { header: 'Đơn giá', cell: (i) => formatCurrencyVnd(i.unitPrice) },
    { header: 'Thành tiền', cell: (i) => formatCurrencyVnd(i.lineTotal ?? i.unitPrice * i.quantity) },
  ];

  return (
    <div data-testid={isPublicOrders ? 'public-order-detail-page' : 'order-detail-page'} className="space-y-4">
      <AppPageHeader title={`Chi tiết đơn hàng ${order.code || order.id}`} />
      {isPublicOrders && <div data-testid="public-order-code" className="text-sm text-slate-600">Mã đơn: {order.code || order.id}</div>}
      <AppCard>
        <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
          <div>
            <div className="text-muted-foreground">Trạng thái đơn</div>
            <div data-testid={isPublicOrders ? 'public-order-status' : 'order-status-badge'} className="font-medium">
              {getStatusLabel(order.status)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Trạng thái thanh toán</div>
            <div data-testid={isPublicOrders ? 'public-payment-status' : 'payment-status-badge'} className="font-medium">
              {getStatusLabel(order.paymentStatus || '')}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Phương thức</div>
            <div className="font-medium">{getStatusLabel(order.paymentMethod || '')}</div>
          </div>
        </div>
      </AppCard>

      <AppTable<OrderItem>
        tableTestId="order-items-table"
        columns={columns}
        data={order.items || []}
        rowKey={(i) => i.id}
      />

      {!isPublicOrders && (
        <div className="flex gap-2">
          <AppButton data-testid="order-cancel-button" variant="outline" disabled>
            Hủy đơn
          </AppButton>
          <AppButton data-testid="order-update-status-button" disabled>
            Cập nhật trạng thái
          </AppButton>
        </div>
      )}
    </div>
  );
};

export default OrderDetailPage;
