import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { receiptApi } from '@services/operation/operation.api';
import type { Receipt } from '@services/operation/operation.types';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';

const ReceiptsPage: React.FC = () => {
  const [items, setItems] = useState<Receipt[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await receiptApi.list({ page, limit: 20 });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 403) setError('Bạn không có quyền xem hóa đơn.');
      else if (e?.response?.status === 404 || e?.response?.status === 405) setError('API hóa đơn chưa khả dụng.');
      else setError(toVietnameseApiError(e, 'Không tải được danh sách hóa đơn.'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [page]);

  const cols: AppTableColumn<Receipt>[] = [
    { header: 'Ma', cell: (r) => r.code || r.id },
    { header: 'Tong', cell: (r) => formatCurrencyVnd(r.totalAmount || 0) },
    { header: 'Phuong thuc', cell: (r) => r.paymentMethod || '-' },
    { header: 'Ngay', cell: (r) => formatDateTime(r.createdAt) },
    { header: 'Chi tiet', cell: (r) => <Link className='underline' to={`/receipts/${r.id}`}>Xem</Link> },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title='Hoa don' message={error} retry={load} />;

  return (
    <div data-testid='receipt-list-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Danh sach hoa don</h1>
      {items.length === 0 ? <EmptyState title='Khong co hoa don' /> : (
        <>
          <AppTable<Receipt> tableTestId='receipt-table' columns={cols} data={items} rowKey={(r) => r.id} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}
    </div>
  );
};

export default ReceiptsPage;

