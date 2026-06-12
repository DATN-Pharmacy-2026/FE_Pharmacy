import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { posApi } from '@services/operation/operation.api';
import type { PosOrderListItem } from '@services/operation/operation.types';
import { AppCard, AppPagination, EmptyState, ErrorState, LoadingState } from '@components/common';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { normalizeRoles } from '@utils/permission';
import {
  getPosAmountValue,
  getPosCashierLabel,
  getPosCreatedAt,
  getPosCustomerLabel,
  getPosDisplayCode,
  getPosPaymentMethodLabel,
  getPosPaymentMethodValue,
  getPosPaymentStatusLabel,
  getPosPaymentStatusValue,
  getPosReceiptId,
} from './pos-display';
import { subscribePosDataChanged } from './pos-sync';
import '@styles/pos/receipts.css';

const PosReceiptsPage: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const { user, canAccessAdmin, hasPermission } = useAuth();
  const [filtered, setFiltered] = useState<PosOrderListItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [appliedPaymentMethod, setAppliedPaymentMethod] = useState('ALL');
  const [appliedPaymentStatus, setAppliedPaymentStatus] = useState('ALL');
  const roleCodes = normalizeRoles(user?.roles);
  const isStaffReceiptScope =
    Boolean(user?.id) &&
    !user?.isSystemAdmin &&
    !canAccessAdmin() &&
    (hasPermission('pos.access') ||
      roleCodes.includes('EMPLOYEE') ||
      roleCodes.includes('PHARMACIST') ||
      roleCodes.includes('STAFF'));

  const load = useCallback(async () => {
    if (!selectedBranchId || !selectedWarehouseId) {
      setError('Vui lòng chọn chi nhánh/kho trước khi xem hóa đơn.');
      setLoading(false);
      setFiltered([]);
      return;
    }

    try {
      setLoading(true);
      const res = await posApi.list({
        page,
        limit: 20,
        branchId: selectedBranchId,
        ...(isStaffReceiptScope ? { cashierUserId: user?.id } : {}),
        ...(appliedSearch ? { search: appliedSearch } : {}),
        ...(appliedFromDate ? { dateFrom: appliedFromDate } : {}),
        ...(appliedToDate ? { dateTo: `${appliedToDate}T23:59:59` } : {}),
      });
      const raw = (res.items || []) as PosOrderListItem[];
      let next = raw;
      if (appliedPaymentMethod && appliedPaymentMethod !== 'ALL') {
        next = next.filter((item) => {
          const m = getPosPaymentMethodValue(item);
          return m && m.toUpperCase() === appliedPaymentMethod.toUpperCase();
        });
      }
      if (appliedPaymentStatus && appliedPaymentStatus !== 'ALL') {
        next = next.filter((item) => {
          const s = getPosPaymentStatusValue(item);
          if (!s) return false;
          const uStatus = s.toUpperCase();
          if (appliedPaymentStatus === 'PENDING') {
            return ['PENDING', 'PAYMENT_PENDING', 'UNPAID'].includes(uStatus);
          }
          return uStatus === appliedPaymentStatus.toUpperCase();
        });
      }
      setFiltered(next);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 405) {
        setError('API danh sách hóa đơn POS chưa khả dụng.');
      } else if (e?.response?.status === 403) {
        setError('Bạn không có quyền xem hóa đơn POS.');
      } else {
        setError(toVietnameseApiError(e, 'Không tải được danh sách hóa đơn POS.'));
      }
    } finally {
      setLoading(false);
    }
  }, [
    appliedPaymentMethod,
    appliedPaymentStatus,
    appliedFromDate,
    appliedSearch,
    appliedToDate,
    isStaffReceiptScope,
    page,
    selectedBranchId,
    selectedWarehouseId,
    user?.id,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const unsubscribe = subscribePosDataChanged(() => {
      void load();
    });
    const handleVisibilityRefresh = () => {
      if (document.visibilityState === 'visible') {
        void load();
      }
    };

    window.addEventListener('focus', handleVisibilityRefresh);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleVisibilityRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, [load]);

  const applyFilters = () => {
    setPage(1);
    setAppliedSearch(search.trim());
    setAppliedFromDate(fromDate);
    setAppliedToDate(toDate);
    setAppliedPaymentMethod(paymentMethod);
    setAppliedPaymentStatus(paymentStatus);
  };

  const resetFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setPaymentMethod('ALL');
    setPaymentStatus('ALL');
    setPage(1);
    setAppliedSearch('');
    setAppliedFromDate('');
    setAppliedToDate('');
    setAppliedPaymentMethod('ALL');
    setAppliedPaymentStatus('ALL');
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title='Hóa đơn POS' message={error} retry={load} />;

  return (
    <div data-testid='pos-receipts-page' className='pos-receipts-page'>
      <div className='pos-receipts-toolbar'>
        <button className='pos-receipts-toolbar-btn'>Tạo phiếu</button>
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
          <input
            className='pos-receipts-input'
            type='date'
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyFilters();
            }}
          />
          <input
            className='pos-receipts-input'
            type='date'
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyFilters();
            }}
          />
          <div className='flex flex-col gap-1 w-full'>
            <span className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wider'>Phương thức</span>
            <select
              className='pos-receipts-input'
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value='ALL'>Tất cả phương thức</option>
              <option value='CASH'>Tiền mặt</option>
              <option value='COD'>COD</option>
              <option value='MOMO'>MoMo</option>
              <option value='VNPAY'>VNPay</option>
              <option value='ZALOPAY'>ZaloPay</option>
              <option value='MOCK'>Mô phỏng</option>
            </select>
          </div>
          <div className='flex flex-col gap-1 w-full mb-1'>
            <span className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wider'>Trạng thái</span>
            <select
              className='pos-receipts-input'
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option value='ALL'>Tất cả trạng thái</option>
              <option value='PAID'>Đã thanh toán</option>
              <option value='PENDING'>Đang chờ</option>
              <option value='FAILED'>Thất bại</option>
              <option value='CANCELLED'>Đã hủy</option>
            </select>
          </div>
          <div className='pos-receipts-filter-actions'>
            <button className='pos-receipts-apply' onClick={applyFilters}>
              Áp dụng
            </button>
            <button className='pos-receipts-reset' onClick={resetFilters}>
              Xóa lọc
            </button>
          </div>
        </aside>

        <section className='pos-receipts-table-wrap'>
          <div className='pos-receipts-table-title'>Danh sách phiếu xuất</div>
          {filtered.length === 0 ? (
            <EmptyState title='Chưa có hóa đơn' description='Danh sách hóa đơn POS đang trống.' />
          ) : (
            <>
              <div className='pos-receipts-table-scroll'>
                <table className='pos-receipts-table' data-testid='pos-receipt-table'>
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th>Mã hóa đơn / Số phiếu</th>
                      <th>Thời gian</th>
                      <th>Khách hàng</th>
                      <th>Tổng tiền</th>
                      <th>Phương thức thanh toán</th>
                      <th>Trạng thái thanh toán</th>
                      <th>Thu ngân</th>
                      <th>Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item, index) => {
                      const createdAt = getPosCreatedAt(item);
                      const receiptId = getPosReceiptId(item);
                      return (
                        <tr key={item.id || `${getPosDisplayCode(item)}-${index}`}>
                          <td>{index + 1}</td>
                          <td>{getPosDisplayCode(item)}</td>
                          <td>{createdAt ? formatDateTime(createdAt) : '-'}</td>
                          <td>{getPosCustomerLabel(item)}</td>
                          <td>{formatCurrencyVnd(getPosAmountValue(item))}</td>
                          <td>{getPosPaymentMethodLabel(getPosPaymentMethodValue(item))}</td>
                          <td>{getPosPaymentStatusLabel(getPosPaymentStatusValue(item))}</td>
                          <td>{getPosCashierLabel(item)}</td>
                          <td>
                            {receiptId ? (
                              <Link className='pos-receipts-view' to={`/pos/receipts/${receiptId}`}>
                                Xem
                              </Link>
                            ) : (
                              <span>-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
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
