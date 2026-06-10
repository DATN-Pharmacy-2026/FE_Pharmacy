import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { posSessionApi, posTerminalApi, storeApi, posPaymentApi } from '@services/operation/operation.api';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useToast } from '@stores/toast.store';
import { AlertCircle, Calendar, Clock, DollarSign, FileText, Info, ShieldAlert, Store, Terminal, User } from 'lucide-react';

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
      <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-500/20'>
        <span className='w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse' />
        Đang mở
      </span>
    );
  }
  if (s === 'CLOSED') {
    return (
      <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-400 border border-slate-500/15'>
        Đã đóng
      </span>
    );
  }
  return (
    <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400 border border-amber-500/20'>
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
  const [isLoading, setIsLoading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState('');
  const [lastReconciliation, setLastReconciliation] = useState<PosSession['reconciliation'] | null>(null);
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  // Stats from live session payments
  const [sessionPayments, setSessionPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Duration ticking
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
      // Deduplicate payments by id (Yêu cầu 4)
      const rawPayments = (res.items || []) as any[];
      const uniquePayments = Array.from(new Map(rawPayments.filter(p => p.id).map(p => [p.id, p])).values());
      const noIdPayments = rawPayments.filter(p => !p.id);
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

  // Clock effect for shift duration (Yêu cầu 6)
  useEffect(() => {
    if (!currentSession?.openedAt) {
      setDurationText('');
      setIsTooLong(false);
      return;
    }

    const updateDuration = () => {
      const opened = new Date(currentSession.openedAt!);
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

  // Calculate live session statistics (Yêu cầu 3)
  const stats = useMemo(() => {
    const paidCashPayments = sessionPayments.filter(
      (p) => String(p.status).toUpperCase() === 'PAID' && String(p.method).toUpperCase() === 'CASH'
    );
    const refundedCashPayments = sessionPayments.filter(
      (p) => String(p.status).toUpperCase() === 'REFUNDED' && String(p.method).toUpperCase() === 'CASH'
    );

    const cashSales = paidCashPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
    const cashRefund = refundedCashPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

    const paidPayments = sessionPayments.filter((p) => String(p.status).toUpperCase() === 'PAID');
    const totalSales = paidPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

    const uniqueOrders = new Set(sessionPayments.map((p) => p.posOrderId || p.posOrder?.id).filter(Boolean));
    const invoiceCount = uniqueOrders.size;

    return {
      cashSales,
      cashRefund,
      totalSales,
      invoiceCount,
    };
  }, [sessionPayments]);

  const expectedCash = useMemo(() => {
    if (!currentSession) return 0;
    return Number(currentSession.openingCash ?? 0) + stats.cashSales - stats.cashRefund;
  }, [currentSession, stats.cashSales, stats.cashRefund]);

  const difference = useMemo(() => {
    if (!closingCash) return null;
    return closingCashAmount - expectedCash;
  }, [closingCash, closingCashAmount, expectedCash]);

  const diffStatus = useMemo(() => {
    if (difference === null) return '';
    if (difference === 0) return 'Khớp tiền';
    if (difference > 0) return 'Thừa tiền';
    return 'Thiếu tiền';
  }, [difference]);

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
    if (!currentSession?.id) {
      setError('Không có ca đang mở để đóng.');
      return;
    }
    if (closingCashAmount < 0) {
      setError('Tiền cuối ca không hợp lệ.');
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

  const isCloseDisabled = !currentSession || closingCash.trim() === '' || isClosing || isLoading;

  return (
    <div data-testid='pos-shift-page' className='space-y-4 pb-10'>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='text-2xl font-bold text-foreground'>Ca bán hàng</h1>
        {currentSession && durationText && (
          <div className='flex items-center gap-1.5 px-3 py-1 bg-muted/60 rounded-lg text-xs font-semibold text-muted-foreground border border-border/40'>
            <Clock size={13} />
            <span>Đang hoạt động: {durationText}</span>
          </div>
        )}
      </div>

      {/* Warning banner for shift open > 24 hours */}
      {currentSession && isTooLong && (
        <div className='rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-400 font-medium flex items-center gap-2 animate-pulse'>
          <ShieldAlert size={18} className='shrink-0 text-rose-500' />
          <span>Ca đang mở quá lâu. Vui lòng kiểm tra và đóng ca.</span>
        </div>
      )}

      {isLoading ? (
        <AppCard>
          <div className='text-sm text-muted-foreground py-4 text-center'>Đang tải thông tin ca bán...</div>
        </AppCard>
      ) : currentSession ? (
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-5 items-start'>
          {/* LEFT COLUMN: SHIFT INFO & CASH STATS */}
          <div className='space-y-5'>
            {/* Card 1: Shift Information */}
            <AppCard>
              <div className='border-b border-border/60 pb-3 mb-4 flex items-center justify-between'>
                <div className='font-bold text-sm text-foreground uppercase tracking-wide flex items-center gap-2'>
                  <Info size={16} className='text-primary' />
                  Thông tin ca làm việc
                </div>
                {getStatusBadge(currentSession.status)}
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm'>
                <div className='flex items-center gap-2.5 p-2 bg-muted/30 rounded-lg'>
                  <FileText size={16} className='text-muted-foreground' />
                  <div>
                    <div className='text-xs text-muted-foreground'>Mã ca ngắn</div>
                    <div className='font-bold text-foreground'>{getShortSessionCode(currentSession.id, currentSession.openedAt)}</div>
                  </div>
                </div>
                <div className='flex items-center gap-2.5 p-2 bg-muted/30 rounded-lg'>
                  <User size={16} className='text-muted-foreground' />
                  <div>
                    <div className='text-xs text-muted-foreground'>Thu ngân</div>
                    <div className='font-bold text-foreground'>{user?.fullName || user?.username || 'Chưa xác định'}</div>
                  </div>
                </div>
                <div className='flex items-center gap-2.5 p-2 bg-muted/30 rounded-lg'>
                  <Terminal size={16} className='text-muted-foreground' />
                  <div>
                    <div className='text-xs text-muted-foreground'>Quầy / Terminal</div>
                    <div className='font-bold text-foreground'>{currentSession.posTerminal?.name || currentSession.posTerminal?.code || 'Terminal-1'}</div>
                  </div>
                </div>
                <div className='flex items-center gap-2.5 p-2 bg-muted/30 rounded-lg'>
                  <Calendar size={16} className='text-muted-foreground' />
                  <div>
                    <div className='text-xs text-muted-foreground'>Thời gian mở</div>
                    <div className='font-bold text-foreground'>
                      {currentSession.openedAt ? new Date(currentSession.openedAt).toLocaleString('vi-VN') : '-'}
                    </div>
                  </div>
                </div>
              </div>
            </AppCard>

            {/* Card 2: Cash details */}
            <AppCard>
              <div className='border-b border-border/60 pb-3 mb-4 font-bold text-sm text-foreground uppercase tracking-wide flex items-center gap-2'>
                <DollarSign size={16} className='text-primary' />
                Tiền mặt trong ca (Live)
              </div>
              {loadingPayments ? (
                <div className='text-xs text-muted-foreground py-4 text-center'>Đang tính toán số liệu đối chiếu...</div>
              ) : (
                <div className='space-y-3'>
                  <div className='grid grid-cols-2 gap-3 text-sm'>
                    <div className='p-3 bg-muted/20 border border-border/40 rounded-xl'>
                      <div className='text-xs text-muted-foreground'>Tiền đầu ca</div>
                      <div className='text-base font-bold text-foreground mt-0.5'>
                        {formatCurrencyVnd(Number(currentSession.openingCash ?? 0))}
                      </div>
                    </div>
                    <div className='p-3 bg-muted/20 border border-border/40 rounded-xl'>
                      <div className='text-xs text-muted-foreground'>Số hóa đơn đã thu</div>
                      <div className='text-base font-bold text-foreground mt-0.5'>
                        {stats.invoiceCount} hóa đơn
                      </div>
                    </div>
                    <div className='p-3 bg-muted/20 border border-border/40 rounded-xl col-span-2 sm:col-span-1'>
                      <div className='text-xs text-muted-foreground'>Tiền mặt đã thu trong ca</div>
                      <div className='text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5'>
                        {formatCurrencyVnd(stats.cashSales)}
                      </div>
                      {stats.cashRefund > 0 && (
                        <div className='text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-0.5'>
                          Hoàn tiền mặt: -{formatCurrencyVnd(stats.cashRefund)}
                        </div>
                      )}
                    </div>
                    <div className='p-3 bg-muted/20 border border-border/40 rounded-xl col-span-2 sm:col-span-1'>
                      <div className='text-xs text-muted-foreground'>Tổng đã thanh toán (các loại)</div>
                      <div className='text-base font-semibold text-foreground mt-0.5'>
                        {formatCurrencyVnd(stats.totalSales)}
                      </div>
                    </div>
                  </div>

                  <div className='p-3.5 bg-primary/5 border border-primary/10 rounded-xl flex items-center justify-between gap-4 mt-2'>
                    <div>
                      <div className='text-xs text-muted-foreground font-semibold'>Tiền mặt đầu ca</div>
                      <div className='text-xs text-muted-foreground/75 mt-0.5'>Tiền đầu ca + tiền mặt đã thu - tiền hoàn</div>
                    </div>
                    <div className='text-lg font-black text-primary'>
                      {formatCurrencyVnd(expectedCash)}
                    </div>
                  </div>

                  {Number(currentSession.openingCash ?? 0) > 10000000 && (
                    <div className='text-xs font-semibold text-amber-600 dark:text-amber-500 flex items-center gap-1.5 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 mt-2 animate-bounce'>
                      <AlertCircle size={14} className='shrink-0 text-amber-500' />
                      <span>Tiền đầu ca lớn bất thường, vui lòng kiểm tra lại.</span>
                    </div>
                  )}
                </div>
              )}
            </AppCard>
          </div>

          {/* RIGHT COLUMN: CLOSE SHIFT INPUT & DISCREPANCY */}
          <div className='space-y-5'>
            <AppCard className='h-full flex flex-col justify-between'>
              <div>
                <div className='border-b border-border/60 pb-3 mb-4 font-bold text-sm text-foreground uppercase tracking-wide flex items-center gap-2'>
                  <Store size={16} className='text-primary' />
                  Đóng ca & Kiểm tiền
                </div>

                <div className='space-y-4'>
                  <label className='block space-y-1.5'>
                    <span className='text-xs font-semibold text-muted-foreground uppercase tracking-wider'>Tiền mặt cuối ca thực tế</span>
                    <div className='relative flex items-center'>
                      <input
                        data-testid='pos-shift-closing-cash-input'
                        className='w-full rounded-xl border border-border bg-card pl-3 pr-10 py-2.5 text-base font-bold text-foreground focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all'
                        value={formatMoneyInput(closingCash)}
                        onChange={(e) => setClosingCash(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder='VD: 1.200.000'
                        disabled={isClosing}
                      />
                      <span className='absolute right-3.5 text-sm font-semibold text-muted-foreground'>đ</span>
                    </div>
                  </label>

                  {/* Discrepancy details */}
                  {difference !== null && (
                    <div className='p-4 rounded-xl border border-border/60 bg-muted/20 space-y-3.5 mt-4 transition-all'>
                      <div className='flex items-center justify-between border-b border-border/40 pb-2.5'>
                        <span className='text-xs text-muted-foreground font-medium'>Kết quả đối chiếu tiền mặt</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${difference === 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : difference > 0
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
                          }`}>
                          {diffStatus}
                        </span>
                      </div>

                      <div className='grid grid-cols-2 gap-4 text-xs font-medium'>
                        <div>
                          <div className='text-muted-foreground'>Tiền mặt đầu ca</div>
                          <div className='text-foreground font-semibold mt-0.5'>{formatCurrencyVnd(expectedCash)}</div>
                        </div>
                        <div>
                          <div className='text-muted-foreground'>Tiền mặt cuối ca</div>
                          <div className='text-foreground font-bold mt-0.5'>{formatCurrencyVnd(closingCashAmount)}</div>
                        </div>
                      </div>

                      <div className='pt-2.5 border-t border-border/40 flex items-center justify-between text-sm'>
                        <span className='text-xs text-muted-foreground font-semibold uppercase tracking-wider'>Chênh lệch</span>
                        <strong className={`font-black ${difference === 0 ? 'text-emerald-600' : difference > 0 ? 'text-amber-600' : 'text-rose-600'}`}>
                          {difference > 0 ? '+' : ''}{formatCurrencyVnd(difference)}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className='pt-6 mt-6 border-t border-border/60'>
                <AppButton
                  data-testid='pos-shift-close-button'
                  onClick={() => setShowConfirmClose(true)}
                  loading={isClosing}
                  disabled={isCloseDisabled}
                  variant={isCloseDisabled ? 'outline' : 'destructive'}
                  className='w-full justify-center text-sm font-bold h-11 rounded-xl'
                >
                  {closingCash.trim() === '' ? 'Nhập tiền cuối ca để đóng ca' : 'Đóng ca'}
                </AppButton>
              </div>
            </AppCard>
          </div>
        </div>
      ) : (
        /* OPEN SHIFT VIEW (EMPTY STATE) */
        <div className='space-y-4 max-w-xl mx-auto'>
          <AppCard className='p-6 space-y-4 text-center'>
            <div className='w-14 h-14 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-2'>
              <Store size={26} />
            </div>
            <div className='space-y-1.5'>
              <h2 className='text-base font-bold text-foreground'>Chưa có ca bán hàng đang mở</h2>
              <p className='text-xs text-muted-foreground max-w-md mx-auto'>
                Vui lòng khai báo số tiền mặt bắt đầu trong ngăn kéo tiền quầy thu ngân (Tiền đầu ca) để mở ca bán hàng mới.
              </p>
            </div>

            <div className='space-y-3.5 text-left pt-4 border-t border-border/60 max-w-sm mx-auto'>
              <label className='block space-y-1.5'>
                <span className='text-xs font-semibold text-muted-foreground uppercase tracking-wider'>Tiền đầu ca (Tiền mặt trong tủ)</span>
                <div className='relative flex items-center'>
                  <input
                    data-testid='pos-shift-opening-cash-input'
                    className='w-full rounded-xl border border-border bg-card pl-3 pr-10 py-2 text-sm font-bold text-foreground focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all'
                    value={formatMoneyInput(openingCash)}
                    onChange={(e) => setOpeningCash(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder='VD: 500.000'
                    disabled={isOpening}
                  />
                  <span className='absolute right-3.5 text-sm font-semibold text-muted-foreground'>đ</span>
                </div>
                {/* Warning for high opening cash (Yêu cầu 7) */}
                {openingCashAmount > 10000000 && (
                  <div className='text-xs font-semibold text-amber-600 dark:text-amber-500 mt-1.5 flex items-center gap-1.5 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20'>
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
                className='w-full justify-center text-sm font-bold h-10 rounded-xl'
              >
                Mở ca làm việc mới
              </AppButton>
            </div>
          </AppCard>

          {/* Reconciliation report of recently closed shift */}
          {lastReconciliation && (
            <div data-testid='pos-shift-reconciliation' className='rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm space-y-3 shadow-sm'>
              <div className='font-semibold text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5'>
                <span className='w-2 h-2 rounded-full bg-emerald-500' />
                Kết quả đối soát ca vừa đóng thành công
              </div>
              <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 pt-2.5 border-t border-emerald-500/10'>
                <div>
                  <div className='text-xs text-muted-foreground font-medium'>Doanh thu tổng</div>
                  <div className='font-bold text-foreground mt-0.5'>{formatCurrencyVnd(Number(lastReconciliation.totalSales ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs text-muted-foreground font-medium'>Tiền mặt đã thu</div>
                  <div className='font-bold text-foreground mt-0.5'>{formatCurrencyVnd(Number(lastReconciliation.cashSales ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs text-muted-foreground font-medium'>Tiền mặt dự kiến</div>
                  <div className='font-bold text-foreground mt-0.5'>{formatCurrencyVnd(Number(lastReconciliation.expectedCash ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs text-muted-foreground font-medium'>Tiền thực tế</div>
                  <div className='font-bold text-foreground mt-0.5'>{formatCurrencyVnd(Number(lastReconciliation.actualCash ?? 0))}</div>
                </div>
                <div>
                  <div className='text-xs text-muted-foreground font-medium'>Chênh lệch</div>
                  <div className={`font-bold mt-0.5 ${Number(lastReconciliation.difference ?? 0) === 0 ? 'text-green-600' : 'text-rose-600'}`}>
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

      {error && <div data-testid='pos-shift-error-message' className='text-sm text-red-600 p-2.5 bg-rose-500/10 rounded-xl border border-rose-500/20'>{error}</div>}

      <ConfirmDialog
        isOpen={showConfirmClose}
        onClose={() => setShowConfirmClose(false)}
        onConfirm={async () => {
          setShowConfirmClose(false);
          await closeShift();
        }}
        title='Xác nhận đóng ca làm việc'
        description='Bạn có chắc chắn muốn đóng ca bán hàng này không? Tất cả các dữ liệu đối chiếu tiền mặt sẽ được lưu trữ để bàn giao.'
        confirmText='Đóng ca'
        cancelText='Hủy'
        variant='danger'
        loading={isClosing}
      />
    </div>
  );
};

export default PosShiftPage;
