import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { posPaymentApi, posSessionApi, posTerminalApi, storeApi } from '@services/operation/operation.api';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useToast } from '@stores/toast.store';
import { AlertCircle, Calendar, Clock, DollarSign, FileText, Info, ShieldAlert, Store, Terminal, User, Coins, Banknote, Scale, ShieldCheck, Wallet, Receipt, CreditCard, Monitor } from 'lucide-react';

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

type PaymentGroup = 'cash' | 'cod' | 'e_wallet' | 'bank_transfer' | 'other';

const parseMoneyInput = (value: string) => Number((value || '').replace(/[^\d]/g, '') || 0);
const toOptionalNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const formatMoneyInput = (value: string) => {
  const digits = (value || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const normalizePaymentMethod = (method: unknown) => String(method || '').trim().toUpperCase().replace(/[\s-]+/g, '_');

const getPaymentGroup = (method: unknown): PaymentGroup => {
  const normalizedMethod = normalizePaymentMethod(method);

  if (['CASH', 'TIEN_MAT'].includes(normalizedMethod)) return 'cash';
  if (normalizedMethod === 'COD') return 'cod';
  if (['MOMO', 'VNPAY', 'ZALOPAY', 'E_WALLET', 'EWALLET', 'VI_DIEN_TU', 'WALLET'].includes(normalizedMethod)) return 'e_wallet';
  if (['BANK_TRANSFER', 'TRANSFER', 'CHUYEN_KHOAN'].includes(normalizedMethod)) return 'bank_transfer';

  return 'other';
};

const getPaymentNetAmount = (payment: any): { value: number; source: 'pos_order_total' | 'receipt_total' | 'payment_total' | 'paid_minus_change' | 'payment_amount' | 'zero' } => {
  const orderTotal = [
    payment?.posOrder?.payableAmount,
    payment?.posOrder?.totalAmount,
    payment?.posOrder?.grandTotal,
  ]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);

  if (orderTotal !== undefined) {
    return { value: orderTotal, source: 'pos_order_total' };
  }

  const receiptTotal = [
    payment?.receipt?.totalAmount,
    payment?.receipt?.grandTotal,
  ]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);

  if (receiptTotal !== undefined) {
    return { value: receiptTotal, source: 'receipt_total' };
  }

  const paymentLevelTotal = [
    payment?.payableAmount,
    payment?.totalAmount,
    payment?.grandTotal,
    payment?.orderTotal,
  ]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);

  if (paymentLevelTotal !== undefined) {
    return { value: paymentLevelTotal, source: 'payment_total' };
  }

  const amountPaid = [payment?.amountPaid, payment?.paidAmount, payment?.posOrder?.amountPaid]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);
  const changeAmount = [payment?.changeAmount, payment?.change, payment?.cashChange, payment?.posOrder?.changeAmount]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);

  if (amountPaid !== undefined && changeAmount !== undefined) {
    return { value: Math.max(amountPaid - changeAmount, 0), source: 'paid_minus_change' };
  }

  const paymentAmount = [payment?.amount, payment?.paymentAmount]
    .map(toOptionalNumber)
    .find((value) => value !== undefined);

  if (paymentAmount !== undefined) {
    return { value: paymentAmount, source: 'payment_amount' };
  }

  return { value: 0, source: 'zero' };
};

const getShortSessionCode = (id: string, openedAt?: string) => {
  const suffix = id.slice(-5).toUpperCase();
  if (!openedAt) return `CA-${suffix}`;
  try {
    const date = new Date(openedAt);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `CA-${yyyy}${mm}${dd}-${suffix}`;
  } catch {
    return `CA-${suffix}`;
  }
};

const getStatusBadge = (status?: string) => {
  const s = String(status || '').toUpperCase();
  if (s === 'OPEN') {
    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'>
        <span className='h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse' />
        Đang mở
      </span>
    );
  }
  if (s === 'CLOSED') {
    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-slate-500/15 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-900/40 dark:text-slate-400'>
        Đã đóng
      </span>
    );
  }
  return (
    <span className='inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-400'>
      Chờ xử lý
    </span>
  );
};

const PosShiftPage: React.FC = () => {
  const { selectedBranchId } = useBranchContext();
  const { user } = useAuth();
  const { push } = useToast();
  const [storeId, setStoreId] = useState('');
  const [posTerminalId, setPosTerminalId] = useState('');
  const [currentSession, setCurrentSession] = useState<PosSession | null>(null);
  const [openingCash, setOpeningCash] = useState('');
  const [closingCash, setClosingCash] = useState('');
  const [closingDifferenceNote, setClosingDifferenceNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState('');
  const [lastReconciliation, setLastReconciliation] = useState<PosSession['reconciliation'] | null>(null);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [sessionPayments, setSessionPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [durationText, setDurationText] = useState('');
  const [isTooLong, setIsTooLong] = useState(false);

  const openingCashAmount = useMemo(() => parseMoneyInput(openingCash), [openingCash]);
  const closingCashAmount = useMemo(() => parseMoneyInput(closingCash), [closingCash]);

  const loadSessionPayments = useCallback(async (sessionId: string) => {
    if (!selectedBranchId) return;
    try {
      setLoadingPayments(true);
      setSessionPayments([]);
      const res = await posPaymentApi.list({
        page: 1,
        limit: 100,
        branchId: selectedBranchId,
        posSessionId: sessionId,
      });
      const rawPayments = (res.items || []) as any[];
      const uniquePayments = Array.from(new Map(rawPayments.filter((p) => p.id).map((p) => [p.id, p])).values());
      const noIdPayments = rawPayments.filter((p) => !p.id);
      setSessionPayments([...uniquePayments, ...noIdPayments]);
    } catch (err) {
      console.error('Failed to load session payments', err);
    } finally {
      setLoadingPayments(false);
    }
  }, [selectedBranchId]);

  const loadContextAndSession = useCallback(async () => {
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
          setSessionPayments([]);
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
  }, [selectedBranchId]);

  useEffect(() => {
    void loadContextAndSession();
  }, [loadContextAndSession]);

  useEffect(() => {
    if (currentSession?.id) {
      void loadSessionPayments(currentSession.id);
    } else {
      setSessionPayments([]);
    }
  }, [currentSession?.id, loadSessionPayments]);

  useEffect(() => {
    if (!currentSession?.openedAt) {
      setDurationText('');
      setIsTooLong(false);
      return;
    }

    const updateDuration = () => {
      const opened = new Date(currentSession.openedAt);
      const now = new Date();
      const diffMs = now.getTime() - opened.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);

      setIsTooLong(diffHrs > 24);

      const hours = Math.floor(diffHrs);
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      const parts = [];
      if (hours > 0) parts.push(`${hours} giờ`);
      if (minutes > 0 || hours > 0) parts.push(`${minutes} phút`);
      parts.push(`${seconds} giây`);

      setDurationText(parts.join(' '));
    };

    updateDuration();
    const interval = setInterval(updateDuration, 1000);
    return () => clearInterval(interval);
  }, [currentSession?.openedAt]);

  const stats = useMemo(() => {
    const paidPayments = sessionPayments.filter((p) => String(p.status).toUpperCase() === 'PAID');
    const refundedPayments = sessionPayments.filter((p) => String(p.status).toUpperCase() === 'REFUNDED');

    const paidPaymentValues = paidPayments.map((payment) => ({
      payment,
      group: getPaymentGroup(payment.method ?? payment.paymentMethod),
      resolved: getPaymentNetAmount(payment),
    }));
    const refundedPaymentValues = refundedPayments.map((payment) => ({
      payment,
      group: getPaymentGroup(payment.method ?? payment.paymentMethod),
      resolved: getPaymentNetAmount(payment),
    }));

    const cashPaidAmount = paidPaymentValues
      .filter(({ group }) => group === 'cash')
      .reduce((sum, item) => sum + item.resolved.value, 0);
    const codPaidAmount = paidPaymentValues
      .filter(({ group }) => group === 'cod')
      .reduce((sum, item) => sum + item.resolved.value, 0);
    const eWalletPaidAmount = paidPaymentValues
      .filter(({ group }) => group === 'e_wallet')
      .reduce((sum, item) => sum + item.resolved.value, 0);
    const bankTransferPaidAmount = paidPaymentValues
      .filter(({ group }) => group === 'bank_transfer')
      .reduce((sum, item) => sum + item.resolved.value, 0);
    const otherPaidAmount = paidPaymentValues
      .filter(({ group }) => group === 'other')
      .reduce((sum, item) => sum + item.resolved.value, 0);
    const cashRefundAmount = refundedPaymentValues
      .filter(({ group }) => group === 'cash')
      .reduce((sum, item) => sum + item.resolved.value, 0);

    const nonCashPaidAmount = eWalletPaidAmount + bankTransferPaidAmount + otherPaidAmount;
    const totalPaidAmount = paidPaymentValues.reduce((sum, item) => sum + item.resolved.value, 0);
    const uniqueOrders = new Set(sessionPayments.map((p) => p.posOrderId || p.posOrder?.id).filter(Boolean));
    const invoiceCount = uniqueOrders.size;
    const unknownMethods = Array.from(new Set(
      paidPaymentValues
        .filter(({ group }) => group === 'other')
        .map(({ payment }) => normalizePaymentMethod(payment.method ?? payment.paymentMethod))
        .filter(Boolean)
    ));
    const cashAmountFallbackCount = paidPaymentValues.filter(
      ({ group, resolved }) => group === 'cash' && resolved.source === 'payment_amount'
    ).length;

    return {
      cashPaidAmount,
      cashRefundAmount,
      codPaidAmount,
      eWalletPaidAmount,
      bankTransferPaidAmount,
      nonCashPaidAmount,
      otherPaidAmount,
      totalPaidAmount,
      invoiceCount,
      unknownMethods,
      cashAmountFallbackCount,
    };
  }, [sessionPayments]);

  const expectedCash = useMemo(() => {
    if (!currentSession) return 0;
    return Number(currentSession.openingCash ?? 0) + stats.cashPaidAmount - stats.cashRefundAmount;
  }, [currentSession, stats.cashPaidAmount, stats.cashRefundAmount]);

  const difference = useMemo(() => {
    if (!closingCash) return null;
    return closingCashAmount - expectedCash;
  }, [closingCash, closingCashAmount, expectedCash]);

  const absDifference = useMemo(() => {
    if (difference === null) return 0;
    return Math.abs(difference);
  }, [difference]);

  const diffStatus = useMemo(() => {
    if (difference === null) return '';
    if (difference === 0) return 'Khớp tiền';
    if (difference > 0) return 'Thừa tiền';
    return 'Thiếu tiền';
  }, [difference]);

  const hasDifference = difference !== null && difference !== 0;
  const requiresDifferenceNote = hasDifference;
  const isLargeDifference = difference !== null && (
    absDifference > 100000 ||
    absDifference > (expectedCash * 0.1)
  );
  const isDifferenceNoteValid = closingDifferenceNote.trim().length > 0;

  const openShift = async () => {
    if (!selectedBranchId || !storeId || !posTerminalId) {
      setError('Thiếu thông tin chi nhánh/cửa hàng/terminal để mở ca.');
      return;
    }
    if (openingCashAmount < 0) {
      setError('Tiền đầu ca không hợp lệ.');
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
      setSessionPayments([]);
      setCurrentSession(session);
      setLastReconciliation(null);
      setOpeningCash('');
      push('Mở ca bán thành công.', 'success');
    } catch (openError) {
      setError(getErrorMessage(openError));
    } finally {
      setIsOpening(false);
    }
  };

  const closeShift = async () => {
    if (closingCash.trim() === '') {
      setError('Vui lòng nhập tiền cuối ca.');
      return;
    }
    if (!currentSession?.id) {
      setError('Không có ca đang mở để đóng.');
      return;
    }
    if (closingCashAmount < 0) {
      setError('Tiền cuối ca không hợp lệ.');
      return;
    }
    if (requiresDifferenceNote && !isDifferenceNoteValid) {
      setError('Vui lòng nhập ghi chú chênh lệch trước khi đóng ca.');
      return;
    }

    setIsClosing(true);
    setError('');
    try {
      const result = await posSessionApi.close(currentSession.id, { closingCash: closingCashAmount });
      setLastReconciliation(result?.reconciliation ?? null);
      setSessionPayments([]);
      setCurrentSession(null);
      setClosingCash('');
      setClosingDifferenceNote('');
      push('Đóng ca bán thành công.', 'success');
      await loadContextAndSession();
    } catch (closeError) {
      setError(getErrorMessage(closeError));
    } finally {
      setIsClosing(false);
    }
  };

  if (!selectedBranchId) {
    return (
      <div data-testid='pos-shift-page' className='space-y-4'>
        <EmptyState title='Chưa chọn chi nhánh' description='Vui lòng chọn chi nhánh POS trước khi quản lý ca.' />
      </div>
    );
  }

  const isCloseDisabled = !currentSession || closingCash.trim() === '' || isClosing || isLoading || (requiresDifferenceNote && !isDifferenceNoteValid);
  const closeButtonText = closingCash.trim() === ''
    ? 'Nhập tiền cuối ca để đóng ca'
    : hasDifference
      ? 'Đóng ca có chênh lệch'
      : 'Đóng ca';
  const closeHelperText = requiresDifferenceNote && !isDifferenceNoteValid
    ? 'Vui lòng nhập ghi chú chênh lệch trước khi đóng ca.'
    : '';
  const closeConfirmDescription = difference === 0
    ? `Bạn có chắc chắn muốn đóng ca này không? Tiền mặt dự kiến: ${formatCurrencyVnd(expectedCash)}. Tiền mặt cuối ca: ${formatCurrencyVnd(closingCashAmount)}. Chênh lệch: ${formatCurrencyVnd(0)}. Ghi chú: ${closingDifferenceNote.trim() || 'Không có'}.`
    : `Ca đang có chênh lệch tiền mặt. Bạn có chắc chắn muốn đóng ca không? Tiền mặt dự kiến: ${formatCurrencyVnd(expectedCash)}. Tiền mặt cuối ca: ${formatCurrencyVnd(closingCashAmount)}. Chênh lệch: ${difference && difference > 0 ? '+' : ''}${formatCurrencyVnd(difference ?? 0)}. Ghi chú: ${closingDifferenceNote.trim() || 'Không có'}.`;

  return (
    <div data-testid='pos-shift-page' className='flex h-[calc(100vh-100px)] flex-col gap-3 overflow-hidden'>
      <div className='flex flex-shrink-0 items-center justify-between gap-4'>

        {currentSession && durationText && (
          <div className='flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'>
            <Clock size={13} />
            <span>Đang hoạt động: {durationText}</span>
          </div>
        )}
      </div>

      {currentSession && isTooLong && (
        <div className='flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-sm font-medium text-rose-700 dark:text-rose-400 animate-pulse'>
          <ShieldAlert size={18} className='shrink-0 text-rose-500' />
          <span>Ca đang mở quá lâu. Vui lòng kiểm tra và đóng ca.</span>
        </div>
      )}

      {isLoading ? (
        <AppCard>
          <div className='py-4 text-center text-sm text-muted-foreground'>Đang tải thông tin ca bán...</div>
        </AppCard>
      ) : currentSession ? (
        <div className='grid flex-1 grid-cols-1 items-stretch gap-4 overflow-hidden lg:grid-cols-2'>
          <div className='flex flex-col gap-4 overflow-hidden'>
            <AppCard className='flex-shrink-0 p-4'>
              <div className='mb-4 flex items-center justify-between border-b border-border/60 pb-3'>
                <div className='flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-foreground'>
                  <div className='flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                    <Info size={14} />
                  </div>
                  Thông tin ca làm việc
                </div>
                {getStatusBadge(currentSession.status)}
              </div>
              <div className='grid grid-cols-1 gap-x-4 gap-y-3 text-base sm:grid-cols-2'>
                <div className='flex items-center gap-3 rounded-xl bg-muted/20 p-3 border border-border/40'>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                    <FileText size={18} />
                  </div>
                  <div>
                    <div className='text-sm text-muted-foreground'>Mã ca ngắn</div>
                    <div className='text-base font-bold text-foreground'>{getShortSessionCode(currentSession.id, currentSession.openedAt)}</div>
                  </div>
                </div>
                <div className='flex items-center gap-3 rounded-xl bg-muted/20 p-3 border border-border/40'>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                    <User size={18} />
                  </div>
                  <div>
                    <div className='text-sm text-muted-foreground'>Thu ngân</div>
                    <div className='text-base font-bold text-foreground'>{user?.fullName || user?.username || 'Chưa xác định'}</div>
                  </div>
                </div>
                <div className='flex items-center gap-3 rounded-xl bg-muted/20 p-3 border border-border/40'>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                    <Monitor size={18} />
                  </div>
                  <div>
                    <div className='text-sm text-muted-foreground'>Quầy / Terminal</div>
                    <div className='text-base font-bold text-foreground'>{currentSession.posTerminal?.name || currentSession.posTerminal?.code || 'Terminal-1'}</div>
                  </div>
                </div>
                <div className='flex items-center gap-3 rounded-xl bg-muted/20 p-3 border border-border/40'>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                    <Calendar size={18} />
                  </div>
                  <div>
                    <div className='text-sm text-muted-foreground'>Thời gian mở</div>
                    <div className='text-base font-bold text-foreground'>
                      {currentSession.openedAt ? new Date(currentSession.openedAt).toLocaleString('vi-VN') : '-'}
                    </div>
                  </div>
                </div>
              </div>
            </AppCard>

            <AppCard className='flex flex-1 flex-col overflow-hidden p-4'>
              <div className='mb-3 flex flex-shrink-0 items-center gap-2 border-b border-border/60 pb-3 text-sm font-bold uppercase tracking-wide text-foreground'>
                <div className='flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                  <DollarSign size={14} />
                </div>
                Tiền trong ca (LIVE)
              </div>
              {loadingPayments ? (
                <div className='py-4 text-center text-xs text-muted-foreground'>Đang tính toán số liệu đối chiếu...</div>
              ) : (
                <div className='flex flex-1 flex-col space-y-2.5 overflow-hidden'>
                  <div className='grid grid-cols-2 gap-2 text-base'>
                    <div className='flex gap-2 rounded-xl border border-border/40 bg-muted/20 p-2.5'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'>
                        <Wallet size={18} />
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>Tiền đầu ca</div>
                        <div className='mt-0.5 text-lg font-bold text-foreground'>
                          {formatCurrencyVnd(Number(currentSession.openingCash ?? 0))}
                        </div>
                      </div>
                    </div>
                    <div className='flex gap-3 rounded-xl border border-border/40 bg-muted/20 p-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                        <Receipt size={18} />
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>Số hóa đơn đã thu</div>
                        <div className='mt-0.5 text-lg font-bold text-foreground'>
                          {stats.invoiceCount} hóa đơn
                        </div>
                      </div>
                    </div>
                    <div className='flex gap-3 rounded-xl border border-border/40 bg-muted/20 p-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'>
                        <Banknote size={18} />
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>Tiền mặt đã thu</div>
                        <div className='mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400'>
                          {formatCurrencyVnd(stats.cashPaidAmount)}
                        </div>
                        <div className='mt-0.5 text-xs text-muted-foreground'>
                          Tiền mặt đã thu là giá trị hóa đơn thanh toán bằng tiền mặt, không bao gồm tiền thừa trả lại khách.
                        </div>
                        {stats.cashRefundAmount > 0 && (
                          <div className='mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
                            Hoàn tiền mặt: -{formatCurrencyVnd(stats.cashRefundAmount)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className='flex gap-3 rounded-xl border border-border/40 bg-muted/20 p-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>Chuyển khoản / ví điện tử</div>
                        <div className='mt-0.5 text-lg font-semibold text-sky-600 dark:text-sky-400'>
                          {formatCurrencyVnd(stats.nonCashPaidAmount)}
                        </div>
                      </div>
                    </div>
                    <div className='flex gap-3 rounded-xl border border-border/40 bg-muted/20 p-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 font-bold text-xs'>
                        COD
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>COD</div>
                        <div className='mt-0.5 text-lg font-semibold text-amber-600 dark:text-amber-400'>
                          {formatCurrencyVnd(stats.codPaidAmount)}
                        </div>
                      </div>
                    </div>
                    <div className='flex gap-3 rounded-xl border border-border/40 bg-muted/20 p-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'>
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <div className='text-sm text-muted-foreground'>Tổng đã thanh toán</div>
                        <div className='mt-0.5 text-lg font-semibold text-foreground'>
                          {formatCurrencyVnd(stats.totalPaidAmount)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='mt-2 flex items-center justify-between gap-4 rounded-xl border border-primary/10 bg-primary/5 p-4'>
                    <div className='flex items-center gap-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                        <Coins size={18} />
                      </div>
                      <div>
                        <div className='text-sm font-bold text-foreground'>Tiền mặt dự kiến</div>
                        <div className='mt-0.5 text-xs text-muted-foreground/75'>Tiền đầu ca + tiền mặt đã thu - tiền hoàn</div>
                      </div>
                    </div>
                    <div className='text-2xl font-black text-primary'>
                      {formatCurrencyVnd(expectedCash)}
                    </div>
                  </div>

                  <div className='flex gap-2 rounded-xl border border-border/50 bg-muted/15 px-4 py-3 text-sm text-muted-foreground'>
                    <Info size={18} className='shrink-0 text-blue-500' />
                    <span>Đối chiếu cuối ca chỉ áp dụng cho tiền mặt trong két. Các khoản MoMo/VNPay/ZaloPay/chuyển khoản được tổng hợp riêng.</span>
                  </div>

                  {stats.unknownMethods.length > 0 && (
                    <div className='rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-700 dark:text-amber-400'>
                      Method chưa map: {stats.unknownMethods.join(', ')}. Các khoản này đang được tính vào nhóm không tiền mặt khác.
                    </div>
                  )}

                  {stats.cashAmountFallbackCount > 0 && (
                    <div className='rounded-xl border border-sky-500/20 bg-sky-500/10 px-3.5 py-3 text-xs text-sky-700 dark:text-sky-300'>
                      {stats.cashAmountFallbackCount} giao dịch tiền mặt đang fallback theo `payment.amount` vì không có đủ field tổng hóa đơn hoặc tiền thừa.
                    </div>
                  )}

                  {Number(currentSession.openingCash ?? 0) > 10000000 && (
                    <div className='mt-2 flex items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-2.5 text-xs font-semibold text-amber-600 dark:text-amber-500 animate-bounce'>
                      <AlertCircle size={14} className='shrink-0 text-amber-500' />
                      <span>Tiền đầu ca lớn bất thường, vui lòng kiểm tra lại.</span>
                    </div>
                  )}
                </div>
              )}
            </AppCard>
          </div>

          <div className='flex h-full flex-col overflow-hidden'>
            <AppCard className='flex h-full flex-col justify-between overflow-hidden p-4'>
              <div className='flex flex-col overflow-y-auto'>
                <div className='mb-3 flex flex-shrink-0 items-center gap-2 border-b border-border/60 pb-3 text-sm font-bold uppercase tracking-wide text-foreground'>
                  <Store size={16} className='text-primary' />
                  Đóng ca & Kiểm tiền
                </div>

                <div className='space-y-4'>
                  <label className='block space-y-1.5'>
                    <span className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>Tiền mặt cuối ca thực tế</span>
                    <div className='relative flex items-center'>
                      <input
                        data-testid='pos-shift-closing-cash-input'
                        className='w-full rounded-xl border border-border bg-card py-2.5 pl-3 pr-10 text-xl font-bold text-foreground outline-none transition-all focus:border-transparent focus:ring-2 focus:ring-primary'
                        value={formatMoneyInput(closingCash)}
                        onChange={(e) => setClosingCash(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder='VD: 1.200.000'
                        disabled={isClosing}
                      />
                      <span className='absolute right-3.5 text-sm font-semibold text-muted-foreground'>đ</span>
                    </div>
                  </label>

                  <div className='mt-6 space-y-4'>
                    <span className='text-sm font-bold uppercase tracking-wider text-muted-foreground'>Đối chiếu</span>
                    <div className='rounded-xl border border-border/60 bg-muted/20 p-2 text-sm font-medium'>
                      <div className='flex items-center justify-between border-b border-border/40 p-3'>
                        <div className='flex items-center gap-3'>
                          <div className='flex h-8 w-8 items-center justify-center rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                            <Coins size={16} />
                          </div>
                          <span className='text-muted-foreground'>Tiền mặt dự kiến</span>
                        </div>
                        <span className='text-base font-bold text-foreground'>{formatCurrencyVnd(expectedCash)}</span>
                      </div>

                      <div className='flex items-center justify-between border-b border-border/40 p-3'>
                        <div className='flex items-center gap-3'>
                          <div className='flex h-8 w-8 items-center justify-center rounded-md bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'>
                            <Banknote size={16} />
                          </div>
                          <span className='text-muted-foreground'>Tiền mặt thực tế</span>
                        </div>
                        <span className='text-base font-bold text-foreground'>
                          {difference !== null ? formatCurrencyVnd(closingCashAmount) : '--'}
                        </span>
                      </div>

                      <div className='flex items-center justify-between border-b border-border/40 p-3'>
                        <div className='flex items-center gap-3'>
                          <div className='flex h-8 w-8 items-center justify-center rounded-md bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400'>
                            <Scale size={16} />
                          </div>
                          <span className='text-muted-foreground'>Chênh lệch</span>
                        </div>
                        <span className={`text-base font-bold ${difference !== null ? (difference === 0 ? 'text-emerald-600' : difference > 0 ? 'text-amber-600' : 'text-rose-600') : 'text-foreground'}`}>
                          {difference !== null ? `${difference > 0 ? '+' : ''}${formatCurrencyVnd(difference)}` : '--'}
                        </span>
                      </div>

                      <div className='flex items-center justify-between p-3'>
                        <div className='flex items-center gap-3'>
                          <div className='flex h-8 w-8 items-center justify-center rounded-md bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'>
                            <ShieldCheck size={16} />
                          </div>
                          <span className='text-muted-foreground'>Trạng thái</span>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          difference === null ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' :
                          difference === 0 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' :
                          difference > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400' :
                          'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
                        }`}>
                          {difference === null ? 'Chưa đối chiếu' : diffStatus}
                        </span>
                      </div>
                    </div>

                    {difference !== null && isLargeDifference && (
                      <div className='flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-sm font-semibold text-rose-700 dark:text-rose-400'>
                        <ShieldAlert size={16} className='mt-0.5 shrink-0 text-rose-500' />
                        <span>Chênh lệch lớn. Vui lòng kiểm tra lại tiền mặt trước khi đóng ca.</span>
                      </div>
                    )}

                    {difference !== null && hasDifference && (
                      <label className='block space-y-1.5'>
                        <span className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>Ghi chú chênh lệch</span>
                        <textarea
                          data-testid='pos-shift-difference-note-input'
                          className='min-h-[88px] w-full resize-y rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-all focus:border-transparent focus:ring-2 focus:ring-primary'
                          value={closingDifferenceNote}
                          onChange={(e) => setClosingDifferenceNote(e.target.value)}
                          placeholder='Nhập lý do thiếu/thừa tiền...'
                          disabled={isClosing}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div className='mt-4 flex-shrink-0 border-t border-border/60 pt-4'>
                <AppButton
                  data-testid='pos-shift-close-button'
                  onClick={() => setShowConfirmClose(true)}
                  loading={isClosing}
                  disabled={isCloseDisabled}
                  variant={isCloseDisabled ? 'outline' : 'destructive'}
                  className='h-11 w-full justify-center rounded-xl text-sm font-bold'
                >
                  {closeButtonText}
                </AppButton>
                {closeHelperText && (
                  <div className='mt-2 text-xs font-medium text-amber-700 dark:text-amber-400'>
                    {closeHelperText}
                  </div>
                )}
              </div>
            </AppCard>
          </div>
        </div>
      ) : (
        <div className='mx-auto max-w-xl space-y-4'>
          <AppCard className='space-y-4 p-6 text-center'>
            <div className='mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary'>
              <Store size={26} />
            </div>
            <div className='space-y-1.5'>
              <h2 className='text-base font-bold text-foreground'>Chưa có ca bán hàng đang mở</h2>
              <p className='mx-auto max-w-md text-xs text-muted-foreground'>
                Vui lòng khai báo số tiền mặt bắt đầu trong ngăn kéo tiền quầy thu ngân (Tiền đầu ca) để mở ca bán hàng mới.
              </p>
            </div>

            <div className='mx-auto max-w-sm space-y-3.5 border-t border-border/60 pt-4 text-left'>
              <label className='block space-y-1.5'>
                <span className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>Tiền đầu ca (Tiền mặt trong tủ)</span>
                <div className='relative flex items-center'>
                  <input
                    data-testid='pos-shift-opening-cash-input'
                    className='w-full rounded-xl border border-border bg-card py-2 pl-3 pr-10 text-sm font-bold text-foreground outline-none transition-all focus:border-transparent focus:ring-2 focus:ring-primary'
                    value={formatMoneyInput(openingCash)}
                    onChange={(e) => setOpeningCash(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder='VD: 500.000'
                    disabled={isOpening}
                  />
                  <span className='absolute right-3.5 text-sm font-semibold text-muted-foreground'>đ</span>
                </div>
                {openingCashAmount > 10000000 && (
                  <div className='mt-1.5 flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/10 p-2 text-xs font-semibold text-amber-600 dark:text-amber-500'>
                    <AlertCircle size={14} className='shrink-0' />
                    <span>Tiền đầu ca lớn bất thường, vui lòng kiểm tra lại.</span>
                  </div>
                )}
              </label>

              <AppButton
                data-testid='pos-shift-open-button'
                onClick={() => void openShift()}
                loading={isOpening}
                disabled={isOpening || isLoading || openingCash.trim() === ''}
                className='h-10 w-full justify-center rounded-xl text-sm font-bold'
              >
                Mở ca làm việc mới
              </AppButton>
            </div>
          </AppCard>

          {lastReconciliation && (
            <div data-testid='pos-shift-reconciliation' className='space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm shadow-sm'>
              <div className='flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-400'>
                <span className='h-2 w-2 rounded-full bg-emerald-500' />
                Kết quả đối soát ca vừa đóng thành công
              </div>
              <div className='grid grid-cols-2 gap-4 border-t border-emerald-500/10 pt-2.5 sm:grid-cols-3 md:grid-cols-5'>
                <div>
                  <div className='text-xs font-medium text-muted-foreground'>Doanh thu tổng</div>
                  <div className='mt-0.5 font-bold text-foreground'>{formatCurrencyVnd(Number(lastReconciliation.totalSales ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs font-medium text-muted-foreground'>Tiền mặt đã thu</div>
                  <div className='mt-0.5 font-bold text-foreground'>{formatCurrencyVnd(Number(lastReconciliation.cashSales ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs font-medium text-muted-foreground'>Tiền mặt dự kiến</div>
                  <div className='mt-0.5 font-bold text-foreground'>{formatCurrencyVnd(Number(lastReconciliation.expectedCash ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs font-medium text-muted-foreground'>Tiền thực tế</div>
                  <div className='mt-0.5 font-bold text-foreground'>{formatCurrencyVnd(Number(lastReconciliation.actualCash ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs font-medium text-muted-foreground'>Chênh lệch</div>
                  <div className={`mt-0.5 font-bold ${Number(lastReconciliation.difference ?? 0) === 0 ? 'text-green-600' : 'text-rose-600'}`}>
                    {formatCurrencyVnd(Number(lastReconciliation.difference ?? 0))}
                    <span className='ml-1 text-xs font-semibold'>
                      ({Number(lastReconciliation.difference ?? 0) === 0 ? 'Khớp' : Number(lastReconciliation.difference ?? 0) > 0 ? 'Thừa' : 'Thiếu'})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <div data-testid='pos-shift-error-message' className='rounded-xl border border-rose-500/20 bg-rose-500/10 p-2.5 text-sm text-red-600'>{error}</div>}

      <ConfirmDialog
        isOpen={showConfirmClose}
        onClose={() => setShowConfirmClose(false)}
        onConfirm={async () => {
          setShowConfirmClose(false);
          await closeShift();
        }}
        title='Xác nhận đóng ca làm việc'
        description={closeConfirmDescription}
        confirmText='Đóng ca'
        cancelText='Hủy'
        variant='danger'
        loading={isClosing}
      />
    </div>
  );
};

export default PosShiftPage;
