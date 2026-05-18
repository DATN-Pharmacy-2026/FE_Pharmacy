import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { receiptApi } from '@services/operation/operation.api';
import type { Receipt } from '@services/operation/operation.types';
import { AppCard, AppPagination, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';

const PosReceiptsPage: React.FC = () => {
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
    } catch {
      setError('Không tải được danh sách hóa đơn POS.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const columns: AppTableColumn<Receipt>[] = [
    { header: 'Mã hóa đơn', cell: (r) => r.code || r.id },
    { header: 'Tổng tiền', cell: (r) => formatCurrencyVnd(r.totalAmount || 0) },
    { header: 'Thanh toán', cell: (r) => r.paymentMethod || '-' },
    { header: 'Thời gian', cell: (r) => formatDateTime(r.createdAt) },
    { header: 'Chi tiết', cell: (r) => <Link className="underline" to={`/pos/receipts/${r.id}`}>Xem</Link> },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title="Hóa đơn POS" message={error} retry={load} />;

  return (
    <div data-testid="pos-receipts-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Hóa đơn POS</h1>
      {items.length === 0 ? (
        <EmptyState title="Chưa có hóa đơn" description="Danh sách hóa đơn POS đang trống." />
      ) : (
        <>
          <AppTable<Receipt> tableTestId="pos-receipt-table" columns={columns} data={items} rowKey={(r) => r.id} />
          <AppCard noPadding>
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          </AppCard>
        </>
      )}
    </div>
  );
};

export default PosReceiptsPage;
