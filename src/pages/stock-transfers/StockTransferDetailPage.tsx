import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppCard, AppPageHeader, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { stockTransferApi } from '@services/operation/operation.api';
import type { StockTransfer, StockTransferItem } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const StockTransferDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [data, setData] = useState<StockTransfer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await stockTransferApi.detail(id);
      setData(res);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được chi tiết phiếu chuyển kho.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const columns: AppTableColumn<StockTransferItem>[] = [
    { header: 'Sản phẩm', cell: (r) => r.productId },
    { header: 'Lô hàng', cell: (r) => r.batchId || '-' },
    { header: 'SL yêu cầu', cell: (r) => r.requestedQty ?? 0 },
    { header: 'SL xuất', cell: (r) => r.shippedQty ?? 0 },
    { header: 'SL nhận', cell: (r) => r.receivedQty ?? 0 },
  ];

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState title='Chi tiết chuyển kho' message={error || 'Không tìm thấy dữ liệu'} retry={load} />;

  return (
    <div data-testid='stock-transfer-detail-page' className='space-y-4'>
      <AppPageHeader
        title={`Chi tiết chuyển kho ${data.transferNo || data.code || data.id.slice(0, 8)}`}
        description='Thông tin tổng quan và danh sách hàng hóa trong phiếu chuyển kho.'
        actions={<Link to='/admin/stock-transfers' className='text-sm underline'>Quay lại danh sách</Link>}
      />
      <AppCard>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-3'>
          <div><span className='text-muted-foreground'>Từ kho:</span> {data.fromWarehouseName || data.fromWarehouseId || '-'}</div>
          <div><span className='text-muted-foreground'>Đến kho:</span> {data.toWarehouseName || data.toWarehouseId || '-'}</div>
          <div><span className='text-muted-foreground'>Trạng thái:</span> {data.status || '-'}</div>
        </div>
      </AppCard>

      {(data.items || []).length === 0 ? (
        <EmptyState title='Phiếu chưa có dòng hàng' description='Không có dữ liệu item để hiển thị.' />
      ) : (
        <AppTable<StockTransferItem> tableTestId='stock-transfer-items-table' columns={columns} data={data.items || []} rowKey={(r) => r.id} />
      )}
    </div>
  );
};

export default StockTransferDetailPage;

