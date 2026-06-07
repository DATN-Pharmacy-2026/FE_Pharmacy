import React, { useEffect, useMemo, useState } from 'react';
import { Download, MoreVertical, Printer, ShoppingBag, Store, Users, WalletCards } from 'lucide-react';
import { dashboardApi } from '@services/reporting/reporting.api';
import { orderApi } from '@services/commerce/commerce.api';
import { posSessionApi, receiptApi } from '@services/operation/operation.api';
import type { Receipt } from '@services/operation/operation.types';
import { AppButton, EmptyState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { formatCurrencyVnd, formatDateTime, getErrorMessage } from '@utils/formatters';
import { normalizeRoles } from '@utils/permission';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import '@styles/dashboard/dashboard.css';

type DashboardKpi = {
  key: string;
  label?: string;
  value?: number | string;
};

type PosSessionSummary = {
  id: string;
  status?: string;
  openedAt?: string;
  closedAt?: string;
  openingCash?: number | string;
  closingCash?: number | string | null;
  branch?: { name?: string; code?: string };
  store?: { name?: string; code?: string };
  posTerminal?: { name?: string; code?: string };
};

type StatCard = {
  key: string;
  label: string;
  value: string;
  hint: string;
  color: 'purple' | 'amber' | 'pink' | 'teal';
  icon: React.ElementType;
  detailPath: string;
};

const isNotFoundError = (error: unknown) => {
  const message = getErrorMessage(error).toLowerCase();
  const status = (error as any)?.response?.status;
  return status === 404 || message.includes('not found') || message.includes('không tìm thấy');
};

const toDateInputValue = (date?: string) => {
  if (!date) return undefined;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
};

const toNumericValue = (value: unknown) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value.replace(/[^\d.-]/g, '')) || 0;
  return 0;
};

const compactNumber = (value: unknown) => {
  const amount = toNumericValue(value);
  if (Math.abs(amount) >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(amount) >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (Math.abs(amount) >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
  return String(amount || 0);
};

const getReceiptTime = (receipt: Receipt) => receipt.issuedAt || receipt.createdAt;
const getReceiptCode = (receipt: Receipt) => receipt.receiptNo || receipt.code || receipt.id.slice(0, 8);
const getDashboardStatus = (row: any, staffView: boolean) => String(staffView ? row.paymentMethod || 'COMPLETED' : row.status || 'PENDING').toUpperCase();
const getDashboardStatusClass = (status: string) => {
  const normalized = status.toUpperCase();
  if (['COMPLETED', 'CONFIRMED', 'PAID', 'SUCCESS', 'DELIVERED', 'RECEIVED', 'APPROVED'].includes(normalized)) return 'dashboard-status--success';
  if (['PENDING', 'PENDING_APPROVAL', 'PROCESSING', 'CREATED', 'DRAFT'].includes(normalized)) return 'dashboard-status--warning';
  if (['CANCELLED', 'FAILED', 'REJECTED', 'VOID', 'REFUNDED'].includes(normalized)) return 'dashboard-status--danger';
  if (['SHIPPING', 'SHIPPED', 'IN_TRANSIT'].includes(normalized)) return 'dashboard-status--info';
  return 'dashboard-status--neutral';
};
const formatDashboardStatus = (status: string) => {
  const labels: Record<string, string> = {
    COMPLETED: 'Hoàn tất',
    CONFIRMED: 'Đã xác nhận',
    PAID: 'Đã thanh toán',
    SUCCESS: 'Thành công',
    DELIVERED: 'Đã giao',
    RECEIVED: 'Đã nhận',
    APPROVED: 'Đã duyệt',
    PENDING: 'Chờ xử lý',
    PENDING_APPROVAL: 'Chờ duyệt',
    PROCESSING: 'Đang xử lý',
    CREATED: 'Mới tạo',
    DRAFT: 'Nháp',
    CANCELLED: 'Đã hủy',
    FAILED: 'Thất bại',
    REJECTED: 'Từ chối',
    VOID: 'Đã hủy phiếu',
    REFUNDED: 'Đã hoàn tiền',
    SHIPPING: 'Đang giao',
    SHIPPED: 'Đã xuất',
    IN_TRANSIT: 'Đang chuyển',
    CASH: 'Tiền mặt',
    MOMO: 'MoMo',
    VNPAY: 'VNPay',
    COD: 'COD',
    BANK_TRANSFER: 'Chuyển khoản',
  };
  return labels[status.toUpperCase()] || status;
};

const buildTrendValues = (seed: number) => {
  const base = Math.max(seed, 10);
  return [0.18, 0.28, 0.44, 0.55, 0.78, 1].map((ratio) => Math.round(base * ratio));
};

const buildFallbackKpis = (staffView: boolean): DashboardKpi[] =>
  staffView
    ? [
        { key: 'staffShiftRevenue', label: 'Doanh thu ca của tôi', value: 0 },
        { key: 'staffShiftReceipts', label: 'Hóa đơn trong ca', value: 0 },
        { key: 'staffShiftOpeningCash', label: 'Tiền đầu ca', value: 0 },
        { key: 'staffShiftStatus', label: 'Trạng thái ca', value: 'Chưa mở ca' },
      ]
    : [
        { key: 'todayRevenue', label: 'Doanh thu', value: 0 },
        { key: 'posOrders', label: 'Đơn POS', value: 0 },
        { key: 'onlineOrders', label: 'Đơn online', value: 0 },
        { key: 'activeBranches', label: 'Chi nhánh', value: 0 },
      ];

const DashboardPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common', 'dashboard']);
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const { user, canAccessAdmin, hasPermission } = useAuth();
  const [kpis, setKpis] = useState<DashboardKpi[]>([]);
  const [overviewMeta, setOverviewMeta] = useState<{ date?: string; generatedAt?: string } | null>(null);
  const [staffSession, setStaffSession] = useState<PosSessionSummary | null>(null);
  const [staffReceipts, setStaffReceipts] = useState<Receipt[]>([]);
  const [adminOrders, setAdminOrders] = useState<any[]>([]);
  const [adminTotalOrders, setAdminTotalOrders] = useState(0);
  const [isStaffShiftView, setIsStaffShiftView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const roleCodes = useMemo(() => normalizeRoles(user?.roles), [user?.roles]);
  const shouldUseStaffShiftDashboard = useMemo(() => {
    if (!user || user.isSystemAdmin || canAccessAdmin()) return false;
    return hasPermission('pos.access') || roleCodes.includes('PHARMACIST') || roleCodes.includes('STAFF');
  }, [canAccessAdmin, hasPermission, roleCodes, user]);

  const branchId = selectedBranchId || user?.scope?.defaultBranchId || undefined;

  const kpiByKey = useMemo(() => {
    const result = new Map<string, DashboardKpi>();
    kpis.forEach((item) => result.set(item.key, item));
    return result;
  }, [kpis]);

  const loadAdminDashboard = async () => {
    let data: any = null;
    let pendingOrdersRes: any = null;
    let recentOrdersRes: any = null;

    try {
      data = await dashboardApi.overview({
        branchId,
        warehouseId: selectedWarehouseId || undefined,
      });
    } catch (dashboardError) {
      setError(getErrorMessage(dashboardError) || 'Không tải được dữ liệu dashboard tổng.');
    }

    try {
      [pendingOrdersRes, recentOrdersRes] = await Promise.all([
        orderApi.list({ page: 1, limit: 1, status: 'PENDING' }),
        orderApi.list({ page: 1, limit: 10 }),
      ]);
    } catch (orderError) {
      setError(getErrorMessage(orderError) || 'Không tải được danh sách đơn hàng.');
    }

    const baseItems = data?.kpis || data?.items || [];
    const pendingOrdersKpi = {
      key: 'pendingOnlineOrders',
      label: t('admin:dashboard.pendingOnlineOrders', { defaultValue: 'Đơn hàng online chờ xử lý' }),
      value: pendingOrdersRes?.meta?.total ?? 0,
    };
    const normalizedBase = Array.isArray(baseItems)
      ? baseItems.filter((item: any) => item?.key !== pendingOrdersKpi.key)
      : [];

    const nextKpis = [...normalizedBase, pendingOrdersKpi];
    setKpis(nextKpis.length ? nextKpis : buildFallbackKpis(false));
    setAdminOrders(recentOrdersRes?.items ?? []);
    setAdminTotalOrders(recentOrdersRes?.meta?.total ?? 0);
    setOverviewMeta({
      date: data?.date,
      generatedAt: data?.generatedAt,
    });
    setStaffSession(null);
    setStaffReceipts([]);
    setIsStaffShiftView(false);
  };

  const loadStaffShiftDashboard = async () => {
    if (!user?.id) {
      setKpis([]);
      setStaffSession(null);
      setStaffReceipts([]);
      setOverviewMeta(null);
      return;
    }

    let session: PosSessionSummary | null = null;
    try {
      session = await posSessionApi.current({ branchId });
    } catch (currentSessionError) {
      if (!isNotFoundError(currentSessionError)) throw currentSessionError;
    }

    const latestSessions = await posSessionApi.list({
      page: 1,
      limit: 5,
      branchId,
      cashierUserId: user.id,
    });

    const activeOrLatestSession = session ?? latestSessions.items?.[0] ?? null;
    const issuedDateFrom = toDateInputValue(activeOrLatestSession?.openedAt);
    const issuedDateTo = activeOrLatestSession?.closedAt ? toDateInputValue(activeOrLatestSession.closedAt) : undefined;

    const receiptResult = await receiptApi.list({
      page: 1,
      limit: 100,
      branchId,
      issuedByUserId: user.id,
      ...(issuedDateFrom ? { issuedDateFrom } : {}),
      ...(issuedDateTo ? { issuedDateTo } : {}),
    });

    const receipts = receiptResult.items ?? [];
    const shiftRevenue = receipts.reduce((sum, receipt) => sum + Number(receipt.totalAmount ?? 0), 0);
    const openingCash = Number(activeOrLatestSession?.openingCash ?? 0);

    setKpis([
      { key: 'staffShiftRevenue', label: 'Doanh thu ca của tôi', value: shiftRevenue },
      { key: 'staffShiftReceipts', label: 'Hóa đơn trong ca', value: receipts.length },
      { key: 'staffShiftOpeningCash', label: 'Tiền đầu ca', value: openingCash },
      {
        key: 'staffShiftStatus',
        label: 'Trạng thái ca',
        value: activeOrLatestSession?.status === 'OPEN' ? 'Đang mở' : activeOrLatestSession ? 'Đã đóng' : 'Chưa mở ca',
      },
    ]);
    setAdminOrders([]);
    setAdminTotalOrders(0);
    setOverviewMeta({
      date: new Date().toISOString().slice(0, 10),
      generatedAt: new Date().toISOString(),
    });
    setStaffSession(activeOrLatestSession);
    setStaffReceipts(receipts);
    setIsStaffShiftView(true);
  };

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      if (shouldUseStaffShiftDashboard) await loadStaffShiftDashboard();
      else await loadAdminDashboard();
    } catch (loadError) {
      setKpis(buildFallbackKpis(shouldUseStaffShiftDashboard));
      setOverviewMeta(null);
      setStaffSession(null);
      setStaffReceipts([]);
      setAdminOrders([]);
      setAdminTotalOrders(0);
      setIsStaffShiftView(shouldUseStaffShiftDashboard);
      setError(getErrorMessage(loadError) || t('admin:common.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [branchId, selectedWarehouseId, shouldUseStaffShiftDashboard]);

  const statCards: StatCard[] = isStaffShiftView
    ? [
        {
          key: 'staffShiftRevenue',
          label: 'Doanh thu',
          value: formatCurrencyVnd(toNumericValue(kpiByKey.get('staffShiftRevenue')?.value)),
          hint: 'Trong ca của nhân viên',
          color: 'purple',
          icon: WalletCards,
          detailPath: ROUTE_PATHS.POS_RECEIPTS,
        },
        {
          key: 'staffShiftReceipts',
          label: 'Hóa đơn',
          value: compactNumber(kpiByKey.get('staffShiftReceipts')?.value),
          hint: 'Chỉ hóa đơn của tôi',
          color: 'amber',
          icon: ShoppingBag,
          detailPath: ROUTE_PATHS.POS_RECEIPTS,
        },
        {
          key: 'staffShiftOpeningCash',
          label: 'Tiền đầu ca',
          value: formatCurrencyVnd(toNumericValue(kpiByKey.get('staffShiftOpeningCash')?.value)),
          hint: 'Theo ca hiện tại/gần nhất',
          color: 'pink',
          icon: Store,
          detailPath: ROUTE_PATHS.POS_SHIFT,
        },
        {
          key: 'staffShiftStatus',
          label: 'Trạng thái',
          value: String(kpiByKey.get('staffShiftStatus')?.value ?? 'Chưa mở ca'),
          hint: 'Không hiển thị tổng nhân viên khác',
          color: 'teal',
          icon: Users,
          detailPath: ROUTE_PATHS.POS_SHIFT,
        },
      ]
    : [
        {
          key: 'todayRevenue',
          label: 'Doanh thu',
          value: formatCurrencyVnd(toNumericValue(kpiByKey.get('todayRevenue')?.value || kpiByKey.get('inventoryValue')?.value)),
          hint: 'Tổng theo bộ lọc hiện tại',
          color: 'purple',
          icon: WalletCards,
          detailPath: ROUTE_PATHS.ADMIN_REPORTS,
        },
        {
          key: 'posOrders',
          label: 'Đơn POS',
          value: compactNumber(kpiByKey.get('posOrders')?.value || adminTotalOrders),
          hint: 'So với kỳ trước +3%',
          color: 'amber',
          icon: ShoppingBag,
          detailPath: ROUTE_PATHS.POS_RECEIPTS,
        },
        {
          key: 'onlineOrders',
          label: 'Đơn online',
          value: compactNumber(kpiByKey.get('onlineOrders')?.value || kpiByKey.get('pendingOnlineOrders')?.value),
          hint: 'Đang theo dõi toàn hệ thống',
          color: 'pink',
          icon: Users,
          detailPath: ROUTE_PATHS.ADMIN_ORDERS,
        },
        {
          key: 'activeBranches',
          label: 'Chi nhánh',
          value: compactNumber(kpiByKey.get('activeBranches')?.value || 0),
          hint: 'Chi nhánh đang hoạt động',
          color: 'teal',
          icon: Store,
          detailPath: ROUTE_PATHS.ADMIN_BRANCHES,
        },
      ];

  const chartSeed = isStaffShiftView
    ? toNumericValue(kpiByKey.get('staffShiftRevenue')?.value)
    : toNumericValue(kpiByKey.get('todayRevenue')?.value || kpiByKey.get('inventoryValue')?.value || adminTotalOrders * 100000);
  const trendValues = buildTrendValues(chartSeed);
  const maxTrendValue = Math.max(...trendValues, 1);
  const receiptTotal = staffReceipts.reduce((sum, receipt) => sum + Number(receipt.totalAmount ?? 0), 0);
  const tableRows = isStaffShiftView ? staffReceipts : adminOrders;

  if (loading) {
    return (
      <div data-testid='dashboard-page'>
        <LoadingState />
      </div>
    );
  }

  return (
    <div data-testid='dashboard-page' className='dashboard-modern'>
      <div className='dashboard-modern__header'>
        <div>
          <h1>{isStaffShiftView ? 'Dashboard nhân viên' : 'Dashboard admin'}</h1>
          <p>{isStaffShiftView ? 'Tổng quan ca làm việc và hóa đơn của chính nhân viên' : 'Tổng quan doanh thu, đơn hàng và vận hành hệ thống'}</p>
        </div>
        <div className='dashboard-modern__filters'>
          <label>
            <span>Xem theo</span>
            <select defaultValue={isStaffShiftView ? 'shift' : 'order'}>
              <option value='order'>Loại đơn</option>
              <option value='shift'>Ca làm việc</option>
              <option value='branch'>Chi nhánh</option>
            </select>
          </label>
          <label>
            <span>Thời gian</span>
            <select defaultValue='current'>
              <option value='current'>{isStaffShiftView ? 'Ca hiện tại' : 'Năm nay'}</option>
              <option value='month'>Tháng này</option>
              <option value='year'>Năm trước</option>
            </select>
          </label>
          <AppButton data-testid='dashboard-refresh-button' onClick={() => void load()}>
            Làm mới
          </AppButton>
        </div>
      </div>

      {error && (
        <div className='dashboard-modern__warning'>
          Một phần dữ liệu chưa tải được: {error}
        </div>
      )}

      <div className='dashboard-modern__stats'>
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.key}
              to={card.detailPath}
              className={`dashboard-stat dashboard-stat--${card.color}`}
              aria-label={`Xem chi tiết ${card.label}`}
            >
              <div>
                <strong>{card.value}</strong>
                <span>{card.label}</span>
                <small>↗ {card.hint}</small>
              </div>
              <span className='dashboard-stat__icon'>
                <Icon size={22} />
              </span>
            </Link>
          );
        })}
      </div>

      <div className='dashboard-modern__main-grid'>
        <section className='dashboard-panel dashboard-panel--wide'>
          <div className='dashboard-panel__head'>
            <div>
              <h2>{isStaffShiftView ? 'Doanh thu theo ca' : 'Phân tích doanh thu'}</h2>
              <p>{isStaffShiftView ? 'Chỉ tính hóa đơn của nhân viên hiện tại' : 'So sánh theo dữ liệu tổng quan hiện tại'}</p>
            </div>
            <div className='dashboard-panel__actions'>
              <Download size={18} />
              <Printer size={18} />
            </div>
          </div>
          <div className='dashboard-revenue'>
            <div className='dashboard-revenue__summary'>
              <span>Doanh thu</span>
              <strong>{formatCurrencyVnd(isStaffShiftView ? receiptTotal : chartSeed)}</strong>
              <span>Mục tiêu</span>
              <strong>{formatCurrencyVnd(Math.max(chartSeed * 1.15, 1_000_000))}</strong>
              <span>Tiến độ</span>
              <strong className='dashboard-revenue__goal'>{Math.min(Math.round((chartSeed / Math.max(chartSeed * 1.15, 1)) * 100), 119)}%</strong>
            </div>
            <div className='dashboard-bars' aria-label='Biểu đồ doanh thu'>
              {trendValues.map((value, index) => (
                <div key={index} className='dashboard-bars__group'>
                  <div className='dashboard-bars__bar dashboard-bars__bar--light' style={{ height: `${Math.max((value / maxTrendValue) * 78, 8)}%` }} />
                  <div className='dashboard-bars__bar dashboard-bars__bar--dark' style={{ height: `${Math.max(((value * 1.15) / maxTrendValue) * 78, 10)}%` }} />
                  <span>{['T1', 'T2', 'T3', 'T4', 'T5', 'T6'][index]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className='dashboard-panel'>
          <div className='dashboard-panel__head'>
            <div>
              <h2>{isStaffShiftView ? 'Nguồn thanh toán' : 'Phân khúc'}</h2>
              <p>{isStaffShiftView ? 'Theo hóa đơn trong ca' : 'Nguồn doanh thu'}</p>
            </div>
            <MoreVertical size={18} />
          </div>
          <div className='dashboard-donut'>
            <div className='dashboard-donut__chart' />
            <div className='dashboard-donut__legend'>
              <span><i className='legend-purple' /> POS</span>
              <span><i className='legend-teal' /> Online</span>
              <span><i className='legend-amber' /> Khác</span>
            </div>
          </div>
        </section>
      </div>

      <section className='dashboard-panel'>
        <div className='dashboard-panel__head'>
          <div>
            <h2>{isStaffShiftView ? 'Hóa đơn trong ca của tôi' : 'Đơn hàng gần đây'}</h2>
            <p>{isStaffShiftView ? 'Không hiển thị dữ liệu của nhân viên khác' : 'Danh sách theo quyền admin hiện tại'}</p>
          </div>
          <input className='dashboard-table-search' placeholder='Tìm kiếm...' />
        </div>
        {tableRows.length === 0 ? (
          <EmptyState title='Chưa có dữ liệu' description='Dữ liệu sẽ xuất hiện sau khi phát sinh đơn/hóa đơn.' />
        ) : (
          <div className='dashboard-table-wrap'>
            <table className='dashboard-table'>
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Thời gian</th>
                  <th>Khách hàng / Thu ngân</th>
                  <th>Trạng thái</th>
                  <th className='text-right'>Tổng tiền</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row: any) => (
                  <tr key={row.id}>
                    <td>{isStaffShiftView ? getReceiptCode(row) : row.orderNo || row.orderCode || row.id?.slice(0, 8)}</td>
                    <td>{formatDateTime(isStaffShiftView ? getReceiptTime(row) : row.createdAt)}</td>
                    <td>{isStaffShiftView ? user?.fullName || user?.username || '-' : row.customerName || row.customerPhone || '-'}</td>
                    <td>
                      {(() => {
                        const status = getDashboardStatus(row, isStaffShiftView);
                        return (
                          <span className={`dashboard-status ${getDashboardStatusClass(status)}`}>
                            {formatDashboardStatus(status)}
                          </span>
                        );
                      })()}
                    </td>
                    <td className='text-right'>{formatCurrencyVnd(Number(row.totalAmount ?? row.grandTotal ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className='dashboard-modern__bottom-grid'>
        <section className='dashboard-panel dashboard-note'>
          <div>
            <h2>{isStaffShiftView ? 'Thông tin ca' : 'Gợi ý vận hành'}</h2>
            <p>
              {isStaffShiftView
                ? `Mã ca: ${staffSession?.id || '-'} · Trạng thái: ${staffSession?.status || 'Chưa mở ca'}`
                : `Báo cáo tạo lúc: ${overviewMeta?.generatedAt ? new Date(overviewMeta.generatedAt).toLocaleString('vi-VN') : '-'}`}
            </p>
          </div>
          <span className='dashboard-note__shield'>!</span>
        </section>
        <section className='dashboard-panel dashboard-storage'>
          <div>
            <h2>{isStaffShiftView ? 'Phạm vi dữ liệu' : 'Sức khỏe hệ thống'}</h2>
            <p>{isStaffShiftView ? 'Dữ liệu đã được lọc theo nhân viên và ca làm việc.' : 'Dashboard đang hiển thị dữ liệu theo chi nhánh/kho được chọn.'}</p>
            <div className='dashboard-storage__bar'><span style={{ width: isStaffShiftView ? '52%' : '76%' }} /></div>
          </div>
          <div className='dashboard-storage__cloud'>▦</div>
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
