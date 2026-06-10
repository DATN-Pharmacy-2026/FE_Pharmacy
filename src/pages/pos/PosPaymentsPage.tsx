import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, ReceiptText, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { posPaymentApi, posSessionApi } from '@services/operation/operation.api';
import type { PosPaymentListItem } from '@services/operation/operation.types';
import { useAuth } from '@hooks/useAuth';
import { useBranchContext } from '@hooks/useBranchContext';
import { formatCurrencyVnd, formatDateTime, getErrorMessage } from '@utils/formatters';
import {
  getPosAmountValue,
  getPosCreatedAt,
  getPosCustomerLabel,
  getPosDisplayCode,
  getPosPaymentMethodLabel,
  getPosPaymentMethodValue,
  getPosPaymentStatusLabel,
  getPosPaymentStatusValue,
  getPosReceiptId,
  isCashPayment,
} from './pos-display';
import { subscribePosDataChanged } from './pos-sync';
import '@styles/pos/receipts.css';

type PosSessionSummary = {
  id: string;
  status?: string;
  openedAt?: string;
  closedAt?: string;
};

const toDateInputValue = (date?: string) => {
  if (!date) return undefined;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
};

const isNotFoundError = (error: unknown) => {
  const status = (error as any)?.response?.status;
  const message = getErrorMessage(error).toLowerCase();
  return status === 404 || message.includes('not found') || message.includes('không tìm thấy');
};

const PosPaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { selectedBranchId } = useBranchContext();
  const [session, setSession] = useState<PosSessionSummary | null>(null);
  const [items, setItems] = useState<PosPaymentListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const totalAmount = useMemo(() => items.reduce((sum, item) => sum + getPosAmountValue(item), 0), [items]);
  const cashCount = useMemo(() => items.filter((item) => isCashPayment(item)).length, [items]);

  const load = useCallback(async () => {
    if (!user?.id || !selectedBranchId) {
      setItems([]);
      setSession(null);
      setIsLoading(false);
      setError('Vui lòng chọn chi nhánh trước khi xem thanh toán POS.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      let activeSession: PosSessionSummary | null = null;
      try {
        activeSession = await posSessionApi.current({ branchId: selectedBranchId });
      } catch (currentSessionError) {
        if (!isNotFoundError(currentSessionError)) throw currentSessionError;
      }

      const latestSessions = await posSessionApi.list({
        page: 1,
        limit: 5,
        branchId: selectedBranchId,
        cashierUserId: user.id,
      });
      const scopedSession = activeSession ?? latestSessions.items?.[0] ?? null;
      const dateFrom = toDateInputValue(scopedSession?.openedAt);
      const dateTo = scopedSession?.closedAt ? toDateInputValue(scopedSession.closedAt) : undefined;

      const result = await posPaymentApi.list({
        page: 1,
        limit: 100,
        branchId: selectedBranchId,
        cashierUserId: user.id,
        ...(scopedSession?.id ? { posSessionId: scopedSession.id } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      });

      setSession(scopedSession);
      setItems((result.items ?? []) as PosPaymentListItem[]);
    } catch (loadError) {
      setItems([]);
      setError(getErrorMessage(loadError) || 'Không tải được thanh toán POS theo ca.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranchId, user?.id]);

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

  if (isLoading) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState title='Thanh toán POS' message={error} retry={load} />;

  return (
    <div data-testid='pos-payments-page' className='pos-receipts-page'>
      <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
        <AppCard>
          <div className='flex items-center gap-3'>
            <WalletCards className='text-primary' size={24} />
            <div>
              <div className='text-sm text-muted-foreground'>Tổng tiền trong ca</div>
              <div className='text-xl font-bold'>{formatCurrencyVnd(totalAmount)}</div>
            </div>
          </div>
        </AppCard>
        <AppCard>
          <div className='flex items-center gap-3'>
            <ReceiptText className='text-primary' size={24} />
            <div>
              <div className='text-sm text-muted-foreground'>Số giao dịch của tôi</div>
              <div className='text-xl font-bold'>{items.length}</div>
            </div>
          </div>
        </AppCard>
        <AppCard>
          <div className='flex items-center gap-3'>
            <CreditCard className='text-primary' size={24} />
            <div>
              <div className='text-sm text-muted-foreground'>Ca làm việc</div>
              <div className='text-sm font-semibold'>{session?.status || 'Chưa mở ca'}</div>
            </div>
          </div>
        </AppCard>
      </div>

      <section className='pos-receipts-table-wrap'>
        <div className='pos-receipts-table-title'>
          Thanh toán POS theo ca của tôi
          <span className='ml-2 text-sm font-normal text-muted-foreground'>Tiền mặt: {cashCount}</span>
        </div>
        {items.length === 0 ? (
          <EmptyState
            title='Chưa có thanh toán trong ca'
            description='Các thanh toán từ hóa đơn POS của nhân viên sẽ hiển thị tại đây.'
          />
        ) : (
          <div className='pos-receipts-table-scroll'>
            <table className='pos-receipts-table' data-testid='pos-payment-table'>
              <thead>
                <tr>
                  <th>Số phiếu</th>
                  <th>Thời gian</th>
                  <th>Khách hàng</th>
                  <th>Phương thức</th>
                  <th>Trạng thái</th>
                  <th>Tổng tiền</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const receiptId = getPosReceiptId(item);
                  const createdAt = getPosCreatedAt(item);
                  return (
                    <tr key={item.id || `${getPosDisplayCode(item)}-${createdAt || 'unknown'}`}>
                      <td>{getPosDisplayCode(item)}</td>
                      <td>{createdAt ? formatDateTime(createdAt) : '-'}</td>
                      <td>{getPosCustomerLabel(item)}</td>
                      <td>{getPosPaymentMethodLabel(getPosPaymentMethodValue(item))}</td>
                      <td>{getPosPaymentStatusLabel(getPosPaymentStatusValue(item))}</td>
                      <td>{formatCurrencyVnd(getPosAmountValue(item))}</td>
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
        )}
      </section>
    </div>
  );
};

export default PosPaymentsPage;
