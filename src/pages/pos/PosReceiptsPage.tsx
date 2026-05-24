import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { receiptApi } from '@services/operation/operation.api';
import type { Receipt } from '@services/operation/operation.types';
import { AppCard, AppPagination, EmptyState, ErrorState, LoadingState } from '@components/common';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';
import { useBranchContext } from '@hooks/useBranchContext';
import '@styles/pos/receipts.css';

const PosReceiptsPage: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [items, setItems] = useState<Receipt[]>([]);
  const [filtered, setFiltered] = useState<Receipt[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [cashOnly, setCashOnly] = useState(false);

  const load = async () => {
    if (!selectedBranchId || !selectedWarehouseId) {
      setError('Vui long chon chi nhanh/kho truoc khi xem hoa don.');
      setLoading(false);
      setItems([]);
      return;
    }
    try {
      setLoading(true);
      const res = await receiptApi.list({ page, limit: 20, branchId: selectedBranchId });
      setItems(res.items);
      setFiltered(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 405) {
        setError('API danh sach hoa don POS chua kha dung.');
      } else if (e?.response?.status === 403) {
        setError('Ban khong co quyen xem hoa don POS.');
      } else {
        setError(toVietnameseApiError(e, 'Khong tai duoc danh sach hoa don POS.'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, selectedBranchId, selectedWarehouseId]);

  useEffect(() => {
    setFiltered(items);
  }, [items]);

  const applyFilters = () => {
    const keyword = search.trim().toLowerCase();
    const next = items.filter((item) => {
      const byKeyword =
        !keyword ||
        (item.code || '').toLowerCase().includes(keyword) ||
        (item.cashierName || '').toLowerCase().includes(keyword) ||
        item.id.toLowerCase().includes(keyword);
      const created = item.createdAt ? new Date(item.createdAt) : null;
      const byFrom = !fromDate || (created ? created >= new Date(fromDate) : false);
      const byTo = !toDate || (created ? created <= new Date(`${toDate}T23:59:59`) : false);
      const byPayment = !cashOnly || (item.paymentMethod || '').toUpperCase() === 'CASH';
      return byKeyword && byFrom && byTo && byPayment;
    });
    setFiltered(next);
  };

  const resetFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setCashOnly(false);
    setFiltered(items);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title='Hoa don POS' message={error} retry={load} />;

  return (
    <div data-testid='pos-receipts-page' className='pos-receipts-page'>
      <div className='pos-receipts-toolbar'>
        <button className='pos-receipts-toolbar-btn'>Tao phieu</button>
        <button className='pos-receipts-toolbar-btn'>Nhap hang</button>
        <button className='pos-receipts-toolbar-btn'>Ban hang</button>
        <button className='pos-receipts-toolbar-btn'>Bao cao</button>
      </div>

      <div className='pos-receipts-layout'>
        <aside className='pos-receipts-filters'>
          <h2 className='pos-receipts-filters-title'>Tim kiem</h2>
          <input
            className='pos-receipts-input'
            placeholder='Tim KH, so phieu, ma...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input className='pos-receipts-input' type='date' value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className='pos-receipts-input' type='date' value={toDate} onChange={(e) => setToDate(e.target.value)} />
          <label className='pos-receipts-check'>
            <input type='checkbox' checked={cashOnly} onChange={(e) => setCashOnly(e.target.checked)} />
            Chi tien mat
          </label>
          <div className='pos-receipts-filter-actions'>
            <button className='pos-receipts-apply' onClick={applyFilters}>Ap dung</button>
            <button className='pos-receipts-reset' onClick={resetFilters}>Xoa loc</button>
          </div>
        </aside>

        <section className='pos-receipts-table-wrap'>
          <div className='pos-receipts-table-title'>Danh sach phieu xuat</div>
          {filtered.length === 0 ? (
            <EmptyState title='Chua co hoa don' description='Danh sach hoa don POS dang trong.' />
          ) : (
            <>
              <div className='pos-receipts-table-scroll'>
                <table className='pos-receipts-table' data-testid='pos-receipt-table'>
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th>So phieu</th>
                      <th>Ngay xuat</th>
                      <th>Ten khach hang</th>
                      <th>Tong tien</th>
                      <th>Thanh toan</th>
                      <th>Thu ngan</th>
                      <th>Chi tiet</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r, index) => (
                      <tr key={r.id}>
                        <td>{index + 1}</td>
                        <td>{r.code || r.id.slice(0, 8)}</td>
                        <td>{formatDateTime(r.createdAt)}</td>
                        <td>{r.cashierName || 'Khach le'}</td>
                        <td>{formatCurrencyVnd(r.totalAmount || 0)}</td>
                        <td>{r.paymentMethod || '-'}</td>
                        <td>{r.cashierName || '-'}</td>
                        <td>
                          <Link className='pos-receipts-view' to={`/pos/receipts/${r.id}`}>Xem</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AppCard noPadding>
                <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
              </AppCard>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default PosReceiptsPage;
