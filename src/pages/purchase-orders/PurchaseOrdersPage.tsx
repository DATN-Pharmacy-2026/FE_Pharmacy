import React, { useEffect, useState } from 'react';
import { AppCard, AppPageHeader, AppPagination, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { purchaseOrderApi } from '@services/operation/operation.api';
import type { PurchaseOrder } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const PurchaseOrdersPage: React.FC = () => {
  const [items, setItems] = useState<PurchaseOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const load = async () => {
    try {
      setLoading(true);
      const res = await purchaseOrderApi.list({ page, limit });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 405) setError('Chức năng phiếu đề xuất mua chưa có API trong bản demo.');
      else setError(toVietnameseApiError(e, 'Không tải được danh sách phiếu đề xuất mua.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const columns: AppTableColumn<PurchaseOrder>[] = [
    { header: 'Ma phieu', cell: (item) => item.code || item.id },
    { header: 'Trang thai', cell: (item) => item.status || '-' },
    { header: 'Tong tien', cell: (item) => item.totalAmount ?? '-' },
    { header: 'Ngay tao', cell: (item) => item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '-' },
  ];

  if (loading) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState title='Phiếu đề xuất mua' message={error} retry={load} />;

  return (
    <div data-testid='admin-purchase-requests-page' className='space-y-4'>
      <AppPageHeader
        title='Phiếu đề xuất mua'
        description='Theo dõi và quản lý danh sách phiếu đề xuất mua.'
      />
      <AppCard noPadding>
        {items.length === 0 ? (
          <EmptyState title='Không có phiếu đề xuất mua' description='Chưa có dữ liệu theo bộ lọc hiện tại.' className='m-4' />
        ) : (
          <>
            <AppTable<PurchaseOrder> tableTestId='admin-purchase-request-table' columns={columns} data={items} rowKey={(item) => item.id} />
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </AppCard>
    </div>
  );
};

export default PurchaseOrdersPage;

