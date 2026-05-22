import React, { useEffect, useState } from 'react';
import { batchApi } from '@services/operation/operation.api';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import type { BatchRow } from '@services/operation/operation.types';

const statusLabel = (expiryDate?: string) => {
  if (!expiryDate) return { text: 'Binh thuong', cls: 'text-slate-600' };
  const days = Math.ceil((new Date(expiryDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: 'Da het han', cls: 'text-red-600' };
  if (days <= 30) return { text: 'Sap het han', cls: 'text-amber-600' };
  return { text: 'Binh thuong', cls: 'text-green-600' };
};

const BatchesPage: React.FC = () => {
  const [items, setItems] = useState<BatchRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await batchApi.list({ page, limit: 20, q: q || undefined, sortBy: 'expiryDate', sortOrder: 'asc' });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError('Khong tai duoc lo/han dung.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const cols: AppTableColumn<BatchRow>[] = [
    { header: 'Batch', cell: (b) => b.batchCode || b.id },
    { header: 'San pham', cell: (b) => b.productName || b.productId || '-' },
    { header: 'So luong', cell: (b) => b.quantity ?? '-' },
    { header: 'Expiry', cell: (b) => b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('vi-VN') : '-' },
    { header: 'Trang thai', cell: (b) => { const s = statusLabel(b.expiryDate); return <span data-testid='batch-status-badge' className={`text-xs ${s.cls}`}>{s.text}</span>; } },
  ];

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState title='Lo / Han dung' message={error} retry={load} />;

  return (
    <div data-testid='batch-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Lo / Han dung</h1>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-2'>
        <input data-testid='table-search-input' className='border rounded px-3 py-2' placeholder='Tim batch / product' value={q} onChange={(e) => setQ(e.target.value)} />
        <input data-testid='batch-expiry-filter' className='border rounded px-3 py-2' type='date' />
        <label className='inline-flex items-center gap-2'><input data-testid='batch-near-expiry-filter' type='checkbox' /> Sap het han</label>
      </div>
      {items.length === 0 ? <EmptyState title='Khong co lo hang' /> : (
        <>
          <AppTable<BatchRow> tableTestId='batch-table' columns={cols} data={items} rowKey={(b) => b.id} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}
    </div>
  );
};

export default BatchesPage;


