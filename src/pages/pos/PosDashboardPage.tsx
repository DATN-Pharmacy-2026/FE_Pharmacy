import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppButton, AppCard, EmptyState, ErrorState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { posSessionApi } from '@services/operation/operation.api';
import { formatCurrencyVnd, formatDateTime, getErrorMessage } from '@utils/formatters';
import { Activity, CreditCard, DollarSign, FileText, RefreshCcw, Wallet } from 'lucide-react';

type PosDashboardResponse = {
  revenue: number;
  orderCount: number;
  openingCash: number;
  cashPaidAmount: number;
  nonCashAmount: number;
  codAmount: number;
  cashRefundAmount: number;
  expectedCash: number;
  currentSessionStatus: 'OPEN' | 'CLOSED' | 'NO_OPEN_SESSION' | string;
  currentSession: null | {
    id: string;
    openedAt?: string;
    closedAt?: string | null;
    openingCash: number;
    status: string;
    branch?: { name?: string; code?: string };
    store?: { name?: string; code?: string };
    posTerminal?: { name?: string; code?: string };
  };
  paymentBreakdown: {
    cash: number;
    card: number;
    bankTransfer: number;
    eWallet: number;
    cod: number;
    other: number;
  };
};

const SESSION_STATUS_LABEL: Record<string, string> = {
  OPEN: 'Dang mo ca',
  CLOSED: 'Da dong ca',
  NO_OPEN_SESSION: 'Chua mo ca',
};

const getSessionCode = (sessionId?: string, openedAt?: string) => {
  if (!sessionId) return '-';
  const suffix = sessionId.slice(-5).toUpperCase();
  if (!openedAt) return `CA-${suffix}`;

  const date = new Date(openedAt);
  if (Number.isNaN(date.getTime())) return `CA-${suffix}`;

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `CA-${yyyy}${mm}${dd}-${suffix}`;
};

const PosDashboardPage: React.FC = () => {
  const { selectedBranchId, selectedBranchName } = useBranchContext();
  const [dashboard, setDashboard] = useState<PosDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!selectedBranchId) {
      setDashboard(null);
      setError('');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const result = await posSessionApi.myDashboard({ branchId: selectedBranchId });
      setDashboard(result);
    } catch (loadError) {
      setDashboard(null);
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasOpenSession = dashboard?.currentSessionStatus === 'OPEN' && dashboard.currentSession;
  const cards = useMemo(
    () => [
      {
        key: 'revenue',
        label: 'Doanh thu',
        value: formatCurrencyVnd(dashboard?.revenue ?? 0),
        icon: DollarSign,
      },
      {
        key: 'orders',
        label: 'Hoa don',
        value: `${dashboard?.orderCount ?? 0}`,
        icon: FileText,
      },
      {
        key: 'openingCash',
        label: 'Tien dau ca',
        value: formatCurrencyVnd(dashboard?.openingCash ?? 0),
        icon: Wallet,
      },
      {
        key: 'expectedCash',
        label: 'Tien mat du kien',
        value: formatCurrencyVnd(dashboard?.expectedCash ?? 0),
        icon: CreditCard,
      },
    ],
    [dashboard],
  );

  if (!selectedBranchId) {
    return (
      <div data-testid="pos-dashboard-page" className="space-y-4">
        <EmptyState
          title="Chua chon chi nhanh"
          description="Vui long chon chi nhanh POS truoc khi xem dashboard ca nhan."
        />
      </div>
    );
  }

  return (
    <div data-testid="pos-dashboard-page" className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tong quan POS ca nhan</h1>
          <p className="text-sm text-muted-foreground">
            So lieu hien tai duoc tinh theo tai khoan dang dang nhap va ca ban hang dang mo tai {selectedBranchName || 'chi nhanh da chon'}.
          </p>
        </div>
        <AppButton
          data-testid="pos-dashboard-refresh-button"
          variant="outline"
          onClick={() => void load()}
          loading={isLoading}
          leftIcon={<RefreshCcw size={16} />}
        >
          Lam moi
        </AppButton>
      </div>

      {error ? (
        <ErrorState
          title="Khong tai duoc dashboard"
          message={error}
          retry={() => void load()}
        />
      ) : null}

      {!error && isLoading ? (
        <AppCard>
          <div className="py-8 text-center text-sm text-muted-foreground">Dang tai dashboard POS...</div>
        </AppCard>
      ) : null}

      {!error && !isLoading && !hasOpenSession ? (
        <EmptyState
          title="Chua mo ca"
          description="Nhan vien nay chua co ca POS dang mo trong chi nhanh hien tai. Khi mo ca moi, dashboard se hien thi doanh thu, hoa don va doi chieu tien mat cua chinh nhan vien."
        />
      ) : null}

      {!error && !isLoading && hasOpenSession ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <AppCard key={card.key}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm text-muted-foreground">{card.label}</div>
                      <div className="mt-2 text-2xl font-bold text-foreground">{card.value}</div>
                    </div>
                    <span className="rounded-xl bg-primary/10 p-2 text-primary">
                      <Icon size={18} />
                    </span>
                  </div>
                </AppCard>
              );
            })}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <AppCard title="Trang thai ca hien tai" description="Dong bo voi man Ca ban hang">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Trang thai</div>
                  <div className="mt-2 text-lg font-bold text-foreground">
                    {SESSION_STATUS_LABEL[dashboard?.currentSessionStatus ?? ''] ?? (dashboard?.currentSessionStatus || '-')}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Ma ca</div>
                  <div className="mt-2 text-lg font-bold text-foreground">
                    {getSessionCode(dashboard?.currentSession?.id, dashboard?.currentSession?.openedAt)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Thoi gian mo</div>
                  <div className="mt-2 text-sm font-semibold text-foreground">
                    {formatDateTime(dashboard?.currentSession?.openedAt)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Quay POS</div>
                  <div className="mt-2 text-sm font-semibold text-foreground">
                    {dashboard?.currentSession?.posTerminal?.name ||
                      dashboard?.currentSession?.posTerminal?.code ||
                      '-'}
                  </div>
                </div>
              </div>
            </AppCard>

            <AppCard title="Phan bo thanh toan" description="Chi tinh du lieu cua nhan vien hien tai">
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Tien mat da thu</span>
                  <strong className="text-foreground">{formatCurrencyVnd(dashboard?.cashPaidAmount ?? 0)}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Khong tien mat</span>
                  <strong className="text-foreground">{formatCurrencyVnd(dashboard?.nonCashAmount ?? 0)}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
                  <span className="text-sm text-muted-foreground">COD</span>
                  <strong className="text-foreground">{formatCurrencyVnd(dashboard?.codAmount ?? 0)}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Hoan tien mat</span>
                  <strong className="text-foreground">{formatCurrencyVnd(dashboard?.cashRefundAmount ?? 0)}</strong>
                </div>
              </div>
            </AppCard>
          </div>

          <AppCard title="Chi tiet doi chieu tien mat" description="Tien dau ca + tien mat da thu - tien hoan">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Wallet size={16} />
                  <span>Tien dau ca</span>
                </div>
                <div className="mt-2 text-xl font-bold text-foreground">
                  {formatCurrencyVnd(dashboard?.openingCash ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <DollarSign size={16} />
                  <span>Tien mat da thu</span>
                </div>
                <div className="mt-2 text-xl font-bold text-foreground">
                  {formatCurrencyVnd(dashboard?.cashPaidAmount ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Activity size={16} />
                  <span>Tien mat du kien</span>
                </div>
                <div className="mt-2 text-xl font-bold text-primary">
                  {formatCurrencyVnd(dashboard?.expectedCash ?? 0)}
                </div>
              </div>
            </div>
          </AppCard>
        </>
      ) : null}
    </div>
  );
};

export default PosDashboardPage;
