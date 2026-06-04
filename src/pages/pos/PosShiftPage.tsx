import React, { useEffect, useMemo, useState } from 'react';
import { AppButton, AppCard, EmptyState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { posSessionApi, posTerminalApi, storeApi } from '@services/operation/operation.api';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useToast } from '@stores/toast.store';

type PosSession = {
  id: string;
  status: string;
  openedAt?: string;
  openingCash?: number;
  branch?: { name?: string; code?: string };
  store?: { name?: string; code?: string };
  posTerminal?: { name?: string; code?: string };
  reconciliation?: {
    totalSales: number;
    expectedCash: number;
    actualCash: number;
    difference: number;
    cashSales?: number;
    cashRefund?: number;
  };
};

const parseMoneyInput = (value: string) => Number((value || '').replace(/[^\d]/g, '') || 0);
const formatMoneyInput = (value: string) => {
  const digits = (value || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const PosShiftPage: React.FC = () => {
  const { selectedBranchId } = useBranchContext();
  const { push } = useToast();
  const [storeId, setStoreId] = useState('');
  const [posTerminalId, setPosTerminalId] = useState('');
  const [currentSession, setCurrentSession] = useState<PosSession | null>(null);
  const [openingCash, setOpeningCash] = useState('');
  const [closingCash, setClosingCash] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState('');
  const [lastReconciliation, setLastReconciliation] = useState<PosSession['reconciliation'] | null>(null);

  const openingCashAmount = useMemo(() => parseMoneyInput(openingCash), [openingCash]);
  const closingCashAmount = useMemo(() => parseMoneyInput(closingCash), [closingCash]);

  const loadContextAndSession = async () => {
    if (!selectedBranchId) return;
    setIsLoading(true);
    setError('');
    try {
      const stores = await storeApi.list({ page: 1, limit: 1, branchId: selectedBranchId, status: 'ACTIVE' });
      const firstStore = stores.items?.[0];
      if (!firstStore?.id) {
        setCurrentSession(null);
        setStoreId('');
        setPosTerminalId('');
        setError('Không tìm thấy cửa hàng đang hoạt động cho chi nhánh đã chọn.');
        return;
      }
      setStoreId(firstStore.id);

      const terminals = await posTerminalApi.list({
        page: 1,
        limit: 1,
        branchId: selectedBranchId,
        storeId: firstStore.id,
        status: 'ACTIVE',
      });
      const firstTerminal = terminals.items?.[0];
      if (!firstTerminal?.id) {
        setCurrentSession(null);
        setPosTerminalId('');
        setError('Không tìm thấy POS terminal đang hoạt động.');
        return;
      }
      setPosTerminalId(firstTerminal.id);

      try {
        const session = await posSessionApi.current({
          branchId: selectedBranchId,
          storeId: firstStore.id,
          posTerminalId: firstTerminal.id,
        });
        setCurrentSession(session);
        setLastReconciliation(null);
      } catch (sessionError) {
        const msg = getErrorMessage(sessionError).toLowerCase();
        if (msg.includes('pos session not found')) {
          setCurrentSession(null);
        } else {
          throw sessionError;
        }
      }
    } catch (loadError) {
      setCurrentSession(null);
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadContextAndSession();
  }, [selectedBranchId]);

  const openShift = async () => {
    if (!selectedBranchId || !storeId || !posTerminalId) {
      setError('Thieu thong tin chi nhanh/cua hang/terminal de mo ca.');
      return;
    }
    if (openingCashAmount < 0) {
      setError('Tiền đầu ca khong hop le.');
      return;
    }

    setIsOpening(true);
    setError('');
    try {
      const session = await posSessionApi.open({
        branchId: selectedBranchId,
        storeId,
        posTerminalId,
        openingCash: openingCashAmount,
      });
      setCurrentSession(session);
      setLastReconciliation(null);
      push('Mở ca ban thanh cong.', 'success');
    } catch (openError) {
      setError(getErrorMessage(openError));
    } finally {
      setIsOpening(false);
    }
  };

  const closeShift = async () => {
    if (!currentSession?.id) {
      setError('Không có ca đang mở để đóng.');
      return;
    }
    if (closingCashAmount < 0) {
      setError('Tiền cuối ca khong hop le.');
      return;
    }

    setIsClosing(true);
    setError('');
    try {
      const result = await posSessionApi.close(currentSession.id, { closingCash: closingCashAmount });
      setLastReconciliation(result?.reconciliation ?? null);
      setCurrentSession(null);
      setClosingCash('');
      push('Đóng ca ban thanh cong.', 'success');
    } catch (closeError) {
      setError(getErrorMessage(closeError));
    } finally {
      setIsClosing(false);
    }
  };

  if (!selectedBranchId) {
    return (
      <div data-testid='pos-shift-page' className='space-y-4'>
        <EmptyState title='Chưa chọn chi nhánh' description='Vui lòng chọn chi nhánh POS trước khi mở ca.' />
      </div>
    );
  }

  return (
    <div data-testid='pos-shift-page' className='space-y-4'>
      <h1 className='text-2xl font-bold text-foreground'>Ca ban hang</h1>

      <AppCard className='space-y-4'>
        {isLoading ? (
          <div className='text-sm text-muted-foreground'>Đang tải thông tin ca bán...</div>
        ) : currentSession ? (
          <div className='space-y-2'>
            <div className='text-sm font-medium text-green-600'>Đang có ca mở</div>
            <div className='text-sm text-foreground'>Mã ca: {currentSession.id}</div>
            <div className='text-sm text-foreground'>Trạng thái: {currentSession.status}</div>
            <div className='text-sm text-foreground'>Mở lúc: {currentSession.openedAt ? new Date(currentSession.openedAt).toLocaleString('vi-VN') : '-'}</div>
            <div className='text-sm text-foreground'>Tiền đầu ca: {formatCurrencyVnd(Number(currentSession.openingCash ?? 0))}</div>
            <div className='text-sm text-foreground'>Quay: {currentSession.posTerminal?.name || currentSession.posTerminal?.code || '-'}</div>
            <label className='block space-y-1 pt-2'>
              <span className='text-sm font-medium text-foreground'>Tiền cuối ca</span>
              <input
                data-testid='pos-shift-closing-cash-input'
                className='w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground'
                value={formatMoneyInput(closingCash)}
                onChange={(e) => setClosingCash(e.target.value.replace(/[^\d]/g, ''))}
                placeholder='VD: 1.200.000'
              />
            </label>
            <AppButton
              data-testid='pos-shift-close-button'
              onClick={() => void closeShift()}
              loading={isClosing}
              disabled={isClosing || isLoading}
            >
              Đóng ca
            </AppButton>
          </div>
        ) : (
          <div className='space-y-3'>
            <div className='text-sm text-foreground'>Chưa có ca mở. Nhập tiền đầu ca để bắt đầu.</div>
            <label className='block space-y-1'>
              <span className='text-sm font-medium text-foreground'>Tiền đầu ca</span>
              <input
                data-testid='pos-shift-opening-cash-input'
                className='w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground'
                value={formatMoneyInput(openingCash)}
                onChange={(e) => setOpeningCash(e.target.value.replace(/[^\d]/g, ''))}
                placeholder='VD: 500.000'
              />
            </label>
            <AppButton
              data-testid='pos-shift-open-button'
              onClick={() => void openShift()}
              loading={isOpening}
              disabled={isOpening || isLoading}
            >
              Mở ca
            </AppButton>
          </div>
        )}
        {lastReconciliation && (
          <div data-testid='pos-shift-reconciliation' className='rounded-xl border border-border bg-muted/30 p-3 text-sm space-y-1'>
            <div className='font-semibold text-foreground'>Ket qua kiem ca</div>
            <div className='text-foreground'>Doanh thu tổng: {formatCurrencyVnd(Number(lastReconciliation.totalSales ?? 0))}</div>
            <div className='text-foreground'>Tiền mặt thu trong ca: {formatCurrencyVnd(Number(lastReconciliation.cashSales ?? 0))}</div>
            <div className='text-foreground'>Tiền mặt hoàn: {formatCurrencyVnd(Number(lastReconciliation.cashRefund ?? 0))}</div>
            <div className='text-foreground'>Tiền kỳ vọng: {formatCurrencyVnd(Number(lastReconciliation.expectedCash ?? 0))}</div>
            <div className='text-foreground'>Tiền thực tế: {formatCurrencyVnd(Number(lastReconciliation.actualCash ?? 0))}</div>
            <div className={Number(lastReconciliation.difference ?? 0) === 0 ? 'text-green-600' : 'text-amber-600'}>
              Chênh lệch: {formatCurrencyVnd(Number(lastReconciliation.difference ?? 0))}
            </div>
          </div>
        )}
        {error && <div data-testid='pos-shift-error-message' className='text-sm text-red-600'>{error}</div>}
      </AppCard>
    </div>
  );
};

export default PosShiftPage;
