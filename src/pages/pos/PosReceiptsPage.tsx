import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { receiptApi } from '@services/operation/operation.api';
import type { Receipt } from '@services/operation/operation.types';
import { AppCard, AppPagination, EmptyState, ErrorState, LoadingState } from '@components/common';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { normalizeRoles } from '@utils/permission';
import '@styles/pos/receipts.css';

const PosReceiptsPage: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const { user, canAccessAdmin, hasPermission } = useAuth();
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
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [appliedCashOnly, setAppliedCashOnly] = useState(false);
  const roleCodes = normalizeRoles(user?.roles);
  const isStaffReceiptScope =
    Boolean(user?.id) &&
    !user?.isSystemAdmin &&
    !canAccessAdmin() &&
    (hasPermission('pos.access') || roleCodes.includes('PHARMACIST') || roleCodes.includes('STAFF'));

  const load = async () => {
    if (!selectedBranchId || !selectedWarehouseId) {
      setError('Vui lòng chọn chi nhánh/kho trước khi xem hóa đơn.');
      setLoading(false);
      setItems([]);
      return;
    }
    try {
      setLoading(true);
      const res = await receiptApi.list({
        page,
        limit: 20,
        branchId: selectedBranchId,
        ...(isStaffReceiptScope ? { issuedByUserId: user?.id } : {}),
        ...(appliedSearch ? { search: appliedSearch } : {}),
        ...(appliedFromDate ? { dateFrom: appliedFromDate } : {}),
        ...(appliedToDate ? { dateTo: `${appliedToDate}T23:59:59` } : {}),
      });
      const raw = res.items || [];
      const next = appliedCashOnly
        ? raw.filter((item) => (item.paymentMethod || '').toUpperCase() === 'CASH')
        : raw;
      setItems(raw);
      setFiltered(next);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 405) {
        setError('API danh sach hoa don POS chua kha dung.');
      } else if (e?.response?.status === 403) {
        setError('Bạn không có quyền xem hóa đơn POS.');
      } else {
        setError(toVietnameseApiError(e, 'Không tải được danh sách hóa đơn POS.'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, selectedBranchId, selectedWarehouseId, appliedSearch, appliedFromDate, appliedToDate, appliedCashOnly]);

  const applyFilters = () => {
    setPage(1);
    setAppliedSearch(search.trim());
    setAppliedFromDate(fromDate);
    setAppliedToDate(toDate);
    setAppliedCashOnly(cashOnly);
  };

  const resetFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setCashOnly(false);
    setPage(1);
    setAppliedSearch('');
    setAppliedFromDate('');
    setAppliedToDate('');
    setAppliedCashOnly(false);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title='Hóa đơn POS' message={error} retry={load} />;

  return (
    <div data-testid='pos-receipts-page' className='pos-receipts-page'>
      <div className='pos-receipts-toolbar'>
        <button className='pos-receipts-toolbar-btn'>Tao phieu</button>
        <button className='pos-receipts-toolbar-btn'>Nhập hàng</button>
        <button className='pos-receipts-toolbar-btn'>Bán hàng</button>
        <button className='pos-receipts-toolbar-btn'>Báo cáo</button>
      </div>

      <div className='pos-receipts-layout'>
        <aside className='pos-receipts-filters'>
          <h2 className='pos-receipts-filters-title'>Tìm kiếm</h2>
          <input
            className='pos-receipts-input'
            placeholder='Tìm KH, số phiếu, mã...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyFilters();
            }}
          />
          <input className='pos-receipts-input' type='date' value={fromDate} onChange={(e) => setFromDate(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(); }} />
          <input className='pos-receipts-input' type='date' value={toDate} onChange={(e) => setToDate(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(); }} />
          <label className='pos-receipts-check'>
            <input type='checkbox' checked={cashOnly} onChange={(e) => setCashOnly(e.target.checked)} />
            Chi tien mat
          </label>
          <div className='pos-receipts-filter-actions'>
            <button className='pos-receipts-apply' onClick={applyFilters}>Áp dụng</button>
            <button className='pos-receipts-reset' onClick={resetFilters}>Xóa lọc</button>
          </div>
        </aside>

        <section className='pos-receipts-table-wrap'>
          <div className='pos-receipts-table-title'>Danh sach phieu xuat</div>
          {filtered.length === 0 ? (
            <EmptyState title='Chưa có hóa đơn' description='Danh sách hóa đơn POS đang trống.' />
          ) : (
            <>
              <div className='pos-receipts-table-scroll'>
                <table className='pos-receipts-table' data-testid='pos-receipt-table'>
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th>Số phiếu</th>
                      <th>Ngày xuất</th>
                      <th>Tên khách hàng</th>
                      <th>Tổng tien</th>
                      <th>Thanh toán</th>
                      <th>Thu ngan</th>
                      <th>Chi tiết</th>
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
