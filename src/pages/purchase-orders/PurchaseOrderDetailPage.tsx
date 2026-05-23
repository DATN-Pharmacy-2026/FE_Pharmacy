import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppCard, AppPageHeader, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { purchaseOrderApi } from '@services/operation/operation.api';
import type { PurchaseOrder, PurchaseOrderItem } from '@services/operation/operation.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';

const PurchaseOrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [data, setData] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await purchaseOrderApi.detail(id);
      setData(res);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được chi tiết phiếu đề xuất mua.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const columns: AppTableColumn<PurchaseOrderItem>[] = [
    { header: 'Sản phẩm', cell: (r) => r.productNameSnapshot || r.productId },
    { header: 'SKU', cell: (r) => r.sku || '-' },
    { header: 'Số lượng', cell: (r) => r.quantity ?? 0 },
    { header: 'Đơn giá', cell: (r) => formatCurrencyVnd(r.unitCost ?? 0) },
    { header: 'Thành tiền', cell: (r) => formatCurrencyVnd(r.totalCost ?? (r.quantity || 0) * (r.unitCost || 0)) },
    { header: 'Đã nhận', cell: (r) => r.receivedQuantity ?? 0 },
  ];

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState title='Chi tiết phiếu đề xuất mua' message={error || 'Không tìm thấy dữ liệu'} retry={load} />;

  return (
    <div data-testid='purchase-order-detail-page' className='space-y-4'>
      <AppPageHeader
        title={`Chi tiết phiếu mua ${data.poNo || data.code || data.id.slice(0, 8)}`}
        description='Thông tin tổng quan và danh sách sản phẩm của phiếu đề xuất mua.'
        actions={<Link to='/admin/purchase-requests' className='text-sm underline'>Quay lại danh sách</Link>}
      />
      <AppCard>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-3'>
          <div><span className='text-muted-foreground'>Nhà cung cấp:</span> {data.supplierName || data.supplierId || '-'}</div>
          <div><span className='text-muted-foreground'>Trạng thái:</span> {data.status || '-'}</div>
          <div><span className='text-muted-foreground'>Tổng tiền:</span> {formatCurrencyVnd(data.totalAmount || 0)}</div>
        </div>
      </AppCard>

      {(data.items || []).length === 0 ? (
        <EmptyState title='Phiếu chưa có dòng hàng' description='Không có dữ liệu item để hiển thị.' />
      ) : (
        <AppTable<PurchaseOrderItem> tableTestId='purchase-order-items-table' columns={columns} data={data.items || []} rowKey={(r) => r.id} />
      )}
    </div>
  );
};

export default PurchaseOrderDetailPage;

