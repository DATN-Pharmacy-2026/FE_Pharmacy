import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppCard, AppPageHeader, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { goodsReceiptApi } from '@services/operation/operation.api';
import type { GoodsReceipt, GoodsReceiptItem } from '@services/operation/operation.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';

const GoodsReceiptDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [data, setData] = useState<GoodsReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await goodsReceiptApi.detail(id);
      setData(res);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được chi tiết phiếu nhập kho.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const columns: AppTableColumn<GoodsReceiptItem>[] = [
    { header: 'Sản phẩm', cell: (r) => r.productId },
    { header: 'Mã lô', cell: (r) => r.batchNo || r.batchId || '-' },
    { header: 'Ngày SX', cell: (r) => (r.manufactureDate ? new Date(r.manufactureDate).toLocaleDateString('vi-VN') : '-') },
    { header: 'HSD', cell: (r) => (r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('vi-VN') : '-') },
    { header: 'Số lượng', cell: (r) => r.quantity ?? 0 },
    { header: 'Đơn giá', cell: (r) => formatCurrencyVnd(r.unitCost ?? 0) },
  ];

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState title='Chi tiết phiếu nhập kho' message={error || 'Không tìm thấy dữ liệu'} retry={load} />;

  return (
    <div data-testid='goods-receipt-detail-page' className='space-y-4'>
      <AppPageHeader
        title={`Chi tiết phiếu nhập ${data.receiptNo || data.code || data.id.slice(0, 8)}`}
        description='Thông tin tổng quan và danh sách hàng hóa đã nhập kho.'
        actions={<Link to='/admin/goods-receipts' className='text-sm underline'>Quay lại danh sách</Link>}
      />
      <AppCard>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-3'>
          <div><span className='text-muted-foreground'>Nhà cung cấp:</span> {data.supplierName || data.supplierId || '-'}</div>
          <div><span className='text-muted-foreground'>Trạng thái:</span> {data.status || '-'}</div>
          <div><span className='text-muted-foreground'>Ngày nhận:</span> {data.receivedAt ? new Date(data.receivedAt).toLocaleDateString('vi-VN') : '-'}</div>
        </div>
      </AppCard>

      {(data.items || []).length === 0 ? (
        <EmptyState title='Phiếu chưa có dòng hàng' description='Không có dữ liệu item để hiển thị.' />
      ) : (
        <AppTable<GoodsReceiptItem> tableTestId='goods-receipt-items-table' columns={columns} data={data.items || []} rowKey={(r) => r.id} />
      )}
    </div>
  );
};

export default GoodsReceiptDetailPage;

