import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  AppCard,
  AppFilterPanel,
  AppPageHeader,
  AppPagination,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  RowActionButton,
  StatusBadge,
  type AppTableColumn,
} from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';

const OrdersPage: React.FC = () => {
  const location = useLocation();
  const isPublicOrders = location.pathname.startsWith('/my-orders');
  const [items, setItems] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');

  const detailPath = isPublicOrders ? ROUTE_PATHS.MY_ORDER_DETAIL : ROUTE_PATHS.ADMIN_ORDER_DETAIL;

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await orderApi.list({
        page,
        limit,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError('Không tải được danh sách đơn hàng.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, paymentStatus]);

  const cols: AppTableColumn<Order>[] = [
    {
      header: 'Mã đơn',
      cell: (o) => <span data-testid={isPublicOrders ? 'public-order-code' : undefined}>{o.code || o.id}</span>,
    },
    {
      header: 'Trạng thái',
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-order-status' : undefined}>
          <StatusBadge status={o.status || 'pending'} />
        </span>
      ),
    },
    {
      header: 'Thanh toán',
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-payment-status' : undefined}>
          <StatusBadge status={o.paymentStatus || 'pending'} />
        </span>
      ),
    },
    { header: 'Tổng tiền', cell: (o) => formatCurrencyVnd(o.totalAmount || 0) },
    { header: 'Ngày tạo', cell: (o) => formatDateTime(o.createdAt) },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      cell: (o) => (
        <div className="flex justify-end gap-2">
          <Link to={detailPath.replace(':id', o.id)}>
            <RowActionButton data-testid="order-detail-button" icon={<Eye size={16} />} label="Xem chi tiết" />
          </Link>
        </div>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant="table" />;
  if (error) return <ErrorState title="Lỗi đơn hàng" message={error} retry={load} />;

  return (
    <div data-testid={isPublicOrders ? 'public-my-orders-page' : 'admin-orders-page'} className="space-y-4">
      <AppPageHeader
        title={isPublicOrders ? 'Đơn hàng của tôi' : 'Đơn hàng online'}
        description={
          isPublicOrders
            ? 'Theo dõi trạng thái đơn hàng và thanh toán của bạn.'
            : 'Theo dõi đơn hàng, trạng thái xử lý và thanh toán.'
        }
      />
      <AppFilterPanel
        onReset={() => {
          setStatus('');
          setPaymentStatus('');
          setPage(1);
        }}
      >
        <select
          data-testid="order-status-filter"
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PENDING">Chờ xử lý</option>
          <option value="CONFIRMED">Đã xác nhận</option>
          <option value="COMPLETED">Hoàn tất</option>
          <option value="CANCELED">Đã hủy</option>
        </select>
        <select
          data-testid="order-payment-status-filter"
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả thanh toán</option>
          <option value="PENDING">Đang chờ</option>
          <option value="PAID">Đã thanh toán</option>
          <option value="FAILED">Thất bại</option>
        </select>
      </AppFilterPanel>

      <AppCard noPadding>
        {items.length === 0 ? (
          <EmptyState
            title="Không có đơn hàng"
            description="Chưa có dữ liệu đơn hàng theo bộ lọc hiện tại."
            className="m-4"
          />
        ) : (
          <>
            <div data-testid={isPublicOrders ? 'public-order-list' : undefined}>
              <AppTable<Order>
                tableTestId="order-table"
                columns={cols}
                data={items}
                rowKey={(o) => o.id}
                rowTestId={isPublicOrders ? (() => 'public-order-item') : undefined}
              />
            </div>
            <AppPagination
              page={page}
              limit={limit}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </AppCard>
    </div>
  );
};

export default OrdersPage;
