import React, { useEffect, useState } from 'react';
import { AppCard, AppPageHeader, AppPagination, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { stockTransferApi } from '@services/operation/operation.api';
import type { StockTransfer } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const StockTransfersPage: React.FC = () => {
  const [items, setItems] = useState<StockTransfer[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const load = async () => {
    try {
      setLoading(true);
      const res = await stockTransferApi.list({ page, limit });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 405) setError('Chức năng chuyển kho chưa có API trong bản demo.');
      else setError(toVietnameseApiError(e, 'Không tải được danh sách chuyển kho.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const columns: AppTableColumn<StockTransfer>[] = [
    { header: 'Ma phieu', cell: (item) => item.code || item.id },
    { header: 'Trang thai', cell: (item) => item.status || '-' },
    { header: 'Ngay tao', cell: (item) => item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '-' },
  ];

  if (loading) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState title='Chuyển kho' message={error} retry={load} />;

  return (
    <div data-testid='admin-stock-transfers-page' className='space-y-4'>
      <AppPageHeader
        title='Chuyển kho'
        description='Theo dõi danh sách lệnh chuyển kho.'
      />
      <AppCard noPadding>
        {items.length === 0 ? (
          <EmptyState title='Không có lệnh chuyển kho' description='Chưa có dữ liệu theo bộ lọc hiện tại.' className='m-4' />
        ) : (
          <>
            <AppTable<StockTransfer> tableTestId='admin-stock-transfer-table' columns={columns} data={items} rowKey={(item) => item.id} />
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </AppCard>
    </div>
  );
};

export default StockTransfersPage;

