import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, MoreVertical, Printer, ShoppingBag, Store, Users, WalletCards } from 'lucide-react';
import { dashboardApi } from '@services/reporting/reporting.api';
import { dashboardService } from '@services/dashboard/dashboard.service';
import type { DashboardDailyRevenueItem } from '@services/dashboard/dashboard.types';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { inventoryApi, posApi, posSessionApi, receiptApi } from '@services/operation/operation.api';
import type { PosOrderListItem, Receipt } from '@services/operation/operation.types';
import { AppButton, AppPagination, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useAuth } from '@hooks/useAuth';
import { formatCurrencyVnd, formatDateTime, formatNumberVnd, getErrorMessage } from '@utils/formatters';
import { normalizeRoles } from '@utils/permission';
import { getStatusBadgeClassName } from '@utils/statusLabels';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { subscribePosDataChanged } from '@pages/pos/pos-sync';
import '@styles/dashboard/dashboard.css';

type DashboardKpi = {
  key: string;
  label?: string;
  value?: number | string;
};

type DashboardRevenuePoint = {
  label: string;
  value: number;
  isSample?: boolean;
  rawLabel?: string;
  date?: string;
};

type DashboardRevenueSegment = {
  key: string;
  label: string;
  value: number;
  color: 'purple' | 'amber' | 'pink' | 'teal';
};

type RevenueBreakdownItem = {
  key: string;
  label: 'POS' | 'Online' | 'Khác';
  value: number;
  percent: number;
  color: string;
};

type DashboardOverviewState = {
  kpis: DashboardKpi[];
  revenueTotal: number;
  previousRevenueTotal: number;
  revenueTarget: number | null;
  revenueSeries: DashboardRevenuePoint[];
  dailyRevenue: DashboardDailyRevenueItem[];
  revenueSegments: DashboardRevenueSegment[];
  operationStatus: Array<{ key: string; label: string; status: 'ready' | 'pending' | 'no_data' | 'error'; message: string }>;
  activeBranches: number;
  pendingOnlineOrdersTotal?: number;
  generatedAt?: string;
  date?: string;
  isSample: boolean;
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
  color: 'purple' | 'amber' | 'pink' | 'teal' | 'success' | 'warning' | 'danger';
  icon: React.ElementType;
  detailPath: string;
};

type OperationalSuggestion = {
  key: string;
  title: string;
  description: string;
  priority: number;
  color: 'warning' | 'danger' | 'success' | 'neutral';
  detailPath: string;
};

type DashboardTimeFilter = { dateFrom: string; dateTo: string };
type DashboardOrderType = 'ALL' | 'POS' | 'ONLINE';
type DashboardChartGranularity = 'DAY' | 'MONTH' | 'YEAR';
type RecentOrdersFilter = 'ALL' | 'POS' | 'ONLINE';
type RecentDashboardOrder = {
  id: string;
  code: string;
  channel: 'POS' | 'ONLINE';
  customerName: string;
  customerPhone?: string;
  status: string;
  totalAmount: number;
  createdAt?: string;
  detailPath?: string;
  rawData: Order | PosOrderListItem;
};

type RevenueChartPoint = {
  key: string;
  date: string;
  label: string;
  posRevenue: number;
  onlineRevenue: number;
  otherRevenue: number;
  totalRevenue: number;
  orderCount: number;
};

const EMPTY_DASHBOARD_STATE: DashboardOverviewState = {
  kpis: [],
  revenueTotal: 0,
  previousRevenueTotal: 0,
  revenueTarget: null,
  revenueSeries: [],
  dailyRevenue: [],
  revenueSegments: [],
  operationStatus: [],
  activeBranches: 0,
  pendingOnlineOrdersTotal: 0,
  isSample: false,
};

const isNotFoundError = (error: unknown) => {
  const message = getErrorMessage(error).toLowerCase();
  const status = (error as any)?.response?.status;
  return status === 404 || message.includes('not found') || message.includes('không tìm thấy');
};

const formatDateOnly = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatShortDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
};

const formatDayOnly = (date: Date) => String(date.getDate()).padStart(2, '0');
const formatMonthOnly = (date: Date) => String(date.getMonth() + 1).padStart(2, '0');

const addDays = (date: Date, amount: number) => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
};

const formatDisplayDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatDayMonthLabel = (value: string | undefined, granularity: DashboardChartGranularity) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  if (granularity === 'YEAR') return String(date.getFullYear());
  if (granularity === 'MONTH') return `Tháng ${formatMonthOnly(date)}/${date.getFullYear()}`;
  return formatShortDate(date);
};

const formatPercentDisplay = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);

const getTimeRangeParams = (filter: DashboardTimeFilter) => {
  const now = new Date();
  return {
    dateFrom: filter.dateFrom || formatDateOnly(now),
    dateTo: filter.dateTo || filter.dateFrom || formatDateOnly(now),
  };
};

const getInclusiveDateRangeParams = (filter: DashboardTimeFilter) => {
  const range = getTimeRangeParams(filter);
  return {
    dateFrom: `${range.dateFrom}T00:00:00.000`,
    dateTo: `${range.dateTo}T23:59:59.999`,
  };
};

const getMonthInputValue = (value?: string) => {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

const getMonthBounds = (monthValue: string) => {
  const [yearRaw, monthRaw] = monthValue.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  if (!year || !month) return null;
  const firstDate = new Date(year, month - 1, 1);
  const lastDate = new Date(year, month, 0);
  return {
    dateFrom: formatDateOnly(firstDate),
    dateTo: formatDateOnly(lastDate),
  };
};

const isSameMonthRange = (filter: DashboardTimeFilter) => {
  const range = getTimeRangeParams(filter);
  const from = new Date(`${range.dateFrom}T00:00:00`);
  const to = new Date(`${range.dateTo}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return false;
  return from.getFullYear() === to.getFullYear() && from.getMonth() === to.getMonth();
};

const formatChartDateLabel = (value: string | Date | undefined, filter: DashboardTimeFilter) => {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return isSameMonthRange(filter) ? formatDayOnly(date) : formatShortDate(date);
};

const getMonthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const buildMonthlyChartLabel = (date: Date, filter: DashboardTimeFilter) => {
  const range = getTimeRangeParams(filter);
  const from = new Date(`${range.dateFrom}T00:00:00`);
  const to = new Date(`${range.dateTo}T00:00:00`);
  const isSameYear =
    !Number.isNaN(from.getTime()) &&
    !Number.isNaN(to.getTime()) &&
    from.getFullYear() === to.getFullYear();
  return isSameYear ? `T${formatMonthOnly(date)}` : `T${formatMonthOnly(date)}/${date.getFullYear()}`;
};

const aggregateRevenueChartPoints = (
  items: RevenueChartPoint[],
  granularity: DashboardChartGranularity,
  filter: DashboardTimeFilter,
) => {
  if (granularity === 'DAY') return items;

  const buckets = new Map<string, RevenueChartPoint>();

  for (const item of items) {
    const date = new Date(item.date);
    if (Number.isNaN(date.getTime())) continue;

    const key = granularity === 'MONTH' ? getMonthKey(date) : String(date.getFullYear());
    const label = granularity === 'MONTH' ? buildMonthlyChartLabel(date, filter) : String(date.getFullYear());
    const bucketDate =
      granularity === 'MONTH'
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`
        : `${date.getFullYear()}-01-01`;

    const current = buckets.get(key) ?? {
      key,
      date: bucketDate,
      label,
      posRevenue: 0,
      onlineRevenue: 0,
      otherRevenue: 0,
      totalRevenue: 0,
      orderCount: 0,
    };

    current.posRevenue += item.posRevenue;
    current.onlineRevenue += item.onlineRevenue;
    current.otherRevenue += item.otherRevenue;
    current.totalRevenue += item.totalRevenue;
    current.orderCount += item.orderCount;

    buckets.set(key, current);
  }

  return Array.from(buckets.values()).sort((left, right) => left.date.localeCompare(right.date));
};

const buildRevenueFallbackSeries = (filter: DashboardTimeFilter): DashboardRevenuePoint[] => {
  const today = new Date();
  const fromDate = new Date(filter.dateFrom || formatDateOnly(today));
  const toDate = new Date(filter.dateTo || filter.dateFrom || formatDateOnly(today));
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()) || fromDate > toDate) {
    const label = formatDisplayDate(filter.dateFrom || formatDateOnly(today));
    return [{ label, rawLabel: label, value: 0, date: filter.dateFrom || today.toISOString() }];
  }
  const totalDays = Math.max(1, Math.floor((toDate.getTime() - fromDate.getTime()) / 86400000) + 1);
  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(fromDate);
    date.setDate(fromDate.getDate() + index);
    const label = formatChartDateLabel(date, filter);
    return { label, rawLabel: label, value: 0, date: date.toISOString() };
  });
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

const buildRevenueAxisTicks = (maxValue: number) => {
  const safeMax = Math.max(0, maxValue);
  if (safeMax === 0) return [0, 100000, 200000, 300000];

  const roughStep = safeMax / 4;
  const magnitude = 10 ** Math.max(String(Math.floor(roughStep)).length - 1, 0);
  const normalized = roughStep / magnitude;
  const stepBase = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = stepBase * magnitude;
  const top = Math.ceil(safeMax / step) * step;

  return Array.from({ length: Math.max(2, top / step) + 1 }, (_, index) => index * step);
};

const normalizeDashboardKey = (key: unknown) => {
  if (typeof key !== 'string') return '';
  const cleaned = key.replace(/[-\s]+/g, '_').trim();
  if (!cleaned.includes('_')) return cleaned;
  return cleaned
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((segment, index) => (index === 0 ? segment : segment.charAt(0).toUpperCase() + segment.slice(1)))
    .join('');
};

const getActiveBranchCount = (branches: Array<{ status?: string; isActive?: boolean }>) => {
  const activeBranches = branches.filter((branch) => {
    if (typeof branch.isActive === 'boolean') return branch.isActive;
    if (typeof branch.status === 'string') return branch.status.toUpperCase() !== 'INACTIVE';
    return true;
  });
  return activeBranches.length || branches.length;
};

const getRevenueColor = (index: number): DashboardRevenueSegment['color'] => {
  const colors: DashboardRevenueSegment['color'][] = ['purple', 'teal', 'amber', 'pink'];
  return colors[index % colors.length];
};

const normalizeOperationStatus = (item: any) => {
  if (!item || typeof item !== 'object') return null;
  const key = normalizeDashboardKey(item.key ?? item.code ?? item.id ?? item.label ?? item.title);
  const label = String(item.label ?? item.title ?? item.name ?? key);
  const statusValue = String(item.status ?? item.state ?? '').toLowerCase();
  const status: 'ready' | 'pending' | 'no_data' | 'error' =
    statusValue === 'ready' || statusValue === 'healthy' || statusValue === 'ok'
      ? 'ready'
      : statusValue === 'pending' || statusValue === 'warning' || statusValue === 'caution'
        ? 'pending'
        : statusValue === 'error' || statusValue === 'down' || statusValue === 'failed'
          ? 'error'
          : 'no_data';
  return {
    key: key || label,
    label,
    status,
    message: String(item.message ?? item.description ?? ''),
  };
};

const hasHealthCheckLabels = (items: Array<{ key: string; label: string }>) => {
  const labels = items.map((item) => stripDiacritics(`${item.key} ${item.label}`));
  const expected = ['api gateway', 'identity service', 'commerce service', 'operation service', 'database', 'redis'];
  return expected.every((needle) => labels.some((label) => label.includes(needle)));
};

const stripDiacritics = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getRevenueBucket = (segment: any) => {
  const normalized = stripDiacritics(`${segment?.key ?? ''} ${segment?.label ?? ''} ${segment?.name ?? ''}`.trim());
  if (normalized.includes('pos') || normalized.includes('quay') || normalized.includes('counter') || normalized.includes('offline')) {
    return 'POS' as const;
  }
  if (
    normalized.includes('online') ||
    normalized.includes('web') ||
    normalized.includes('app') ||
    normalized.includes('internet') ||
    normalized.includes('ecommerce') ||
    normalized.includes('e_commerce')
  ) {
    return 'Online' as const;
  }
  return 'Khác' as const;
};

const extractArray = (source: any, keys: string[]) => {
  for (const key of keys) {
    const value = key.split('.').reduce<any>((current, part) => current?.[part], source);
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.items)) return value.items;
  }
  return [];
};

const extractNumber = (source: any, keys: string[]) => {
  for (const key of keys) {
    const value = key.split('.').reduce<any>((current, part) => current?.[part], source);
    const amount = toNumericValue(value);
    if (amount !== 0 || value === 0 || value === '0') return amount;
  }
  return 0;
};

const normalizeKpi = (item: any): DashboardKpi | null => {
  if (!item || typeof item !== 'object') return null;
  const key = normalizeDashboardKey(item.key ?? item.code ?? item.metricCode ?? item.id);
  if (!key) return null;

  return {
    key,
    label: item.label ?? item.title ?? item.name,
    value: item.value ?? item.metricValue ?? item.amount ?? item.total ?? 0,
  };
};

const normalizeRevenueSeries = (source: any): DashboardRevenuePoint[] => {
  const candidates = extractArray(source, [
    'revenueSeries',
    'revenueTrend',
    'trend',
    'chart.revenue',
    'charts.revenue',
    'data.revenueSeries',
  ]);

  return candidates
    .map((item: any, index: number): DashboardRevenuePoint | null => {
      if (typeof item === 'number') {
        return { label: `P${index + 1}`, rawLabel: `P${index + 1}`, value: item };
      }
      if (!item || typeof item !== 'object') return null;
      const value = toNumericValue(item.value ?? item.amount ?? item.revenue ?? item.total ?? 0);
      const label = String(item.label ?? item.name ?? item.period ?? item.date ?? `P${index + 1}`);
      const date = typeof item.date === 'string' ? item.date : typeof item.day === 'string' ? item.day : typeof item.periodStart === 'string' ? item.periodStart : undefined;
      return value > 0 || item.value === 0 || item.amount === 0
        ? { label, rawLabel: label, date, value, isSample: Boolean(item.isSample ?? item.sample) }
        : null;
    })
    .filter((item: DashboardRevenuePoint | null): item is DashboardRevenuePoint => Boolean(item));
};

const normalizeRevenueSegments = (source: any): DashboardRevenueSegment[] => {
  const candidates = extractArray(source, [
    'revenueSegments',
    'segments',
    'breakdown',
    'revenueBreakdown',
    'data.revenueSegments',
  ]);

  const aggregated = new Map<
    RevenueBreakdownItem['label'],
    { key: string; label: RevenueBreakdownItem['label']; value: number; color: RevenueBreakdownItem['color'] }
  >([
    ['POS', { key: 'pos', label: 'POS', value: 0, color: '#5b00e8' }],
    ['Online', { key: 'online', label: 'Online', value: 0, color: '#2aa89e' }],
    ['Khác', { key: 'other', label: 'Khác', value: 0, color: '#ffb800' }],
  ]);

  const sourceSegments = candidates
    .map((item: any, index: number): DashboardRevenueSegment | null => {
      if (!item || typeof item !== 'object') return null;
      const value = toNumericValue(item.value ?? item.amount ?? item.revenue ?? item.total ?? 0);
      const label = String(item.label ?? item.name ?? item.channel ?? item.type ?? `Segment ${index + 1}`);
      if (!label && value === 0) return null;
      return {
        key: normalizeDashboardKey(item.key ?? item.code ?? label) || `segment_${index + 1}`,
        label: label || `Segment ${index + 1}`,
        value,
        color: getRevenueColor(index),
      };
    })
    .filter((item: DashboardRevenueSegment | null): item is DashboardRevenueSegment => Boolean(item));

  for (const segment of sourceSegments) {
    const bucket = getRevenueBucket(segment);
    const current = aggregated.get(bucket);
    if (current) current.value += segment.value;
  }

  const summaryBuckets = [
    { key: 'posRevenue', label: 'POS' as const, color: '#5b00e8' },
    { key: 'onlineRevenue', label: 'Online' as const, color: '#2aa89e' },
    { key: 'otherRevenue', label: 'Khác' as const, color: '#ffb800' },
  ];

  for (const bucket of summaryBuckets) {
    const value = extractNumber(source, [
      bucket.key,
      `summary.${bucket.key}`,
      `kpis.${bucket.key}`,
      `${bucket.key.replace(/([A-Z])/g, '_$1').toLowerCase()}`,
    ]);
    if (value > 0) {
      const current = aggregated.get(bucket.label);
      if (current) current.value += value;
    }
  }

  const normalized = Array.from(aggregated.values());
  const total = normalized.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return [];
  return normalized.map((item) => ({
    key: item.key,
    label: item.label,
    value: item.value,
    color: item.color === '#5b00e8' ? 'purple' : item.color === '#2aa89e' ? 'teal' : 'amber',
  }));
};

const buildDashboardState = (raw: any, branches: Array<{ status?: string; isActive?: boolean }>): DashboardOverviewState => {
  const source = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
  const rawItems = extractArray(source, ['kpis', 'items', 'metrics', 'summary']);
  const kpiMap = new Map<string, DashboardKpi>();

  for (const item of rawItems as any[]) {
    const kpi = normalizeKpi(item);
    if (!kpi) continue;
    kpiMap.set(kpi.key, kpi);
  }

  const revenueSeries = normalizeRevenueSeries(source);
  const revenueSegments = normalizeRevenueSegments(source);
  const normalizedOperationStatus = extractArray(source, [
    'operationStatus',
    'operations',
    'services',
    'systemStatus',
    'healthStatus',
  ])
    .map((item: any) => normalizeOperationStatus(item))
    .filter((item: any): item is NonNullable<ReturnType<typeof normalizeOperationStatus>> => Boolean(item));
  const revenueFromSeries = revenueSeries.reduce((sum, point) => sum + point.value, 0);
  const revenueFromSegments = revenueSegments.reduce((sum, segment) => sum + segment.value, 0);
  const revenueTotal = extractNumber(source, [
    'todayRevenue',
    'today_revenue',
    'revenue',
    'totalRevenue',
    'revenueTotal',
    'summary.todayRevenue',
    'summary.revenue',
    'kpis.todayRevenue',
  ]) || revenueFromSeries || revenueFromSegments;
  const previousRevenueTotal = extractNumber(source, [
    'previousRevenueTotal',
    'yesterdayRevenue',
    'yesterday_revenue',
    'previous_revenue',
    'summary.previousRevenueTotal',
    'summary.yesterdayRevenue',
    'kpis.previousRevenueTotal',
  ]);
  const revenueTarget = extractNumber(source, [
    'revenueTarget',
    'targetRevenue',
    'goalRevenue',
    'revenueGoal',
    'summary.revenueTarget',
    'summary.targetRevenue',
    'summary.goalRevenue',
    'kpis.revenueTarget',
    'kpis.targetRevenue',
  ]);

  const activeBranches = extractNumber(source, [
    'activeBranches',
    'active_branches',
    'summary.activeBranches',
    'kpis.activeBranches',
  ]) || getActiveBranchCount(branches);

  if (!kpiMap.has('todayRevenue')) {
    kpiMap.set('todayRevenue', { key: 'todayRevenue', label: 'Doanh thu hôm nay', value: revenueTotal });
  }
  if (!kpiMap.has('activeBranches')) {
    kpiMap.set('activeBranches', { key: 'activeBranches', label: 'Chi nhánh', value: activeBranches });
  }

  const rawPendingOnlineOrders = extractNumber(source, ['pendingOnlineOrders', 'pending_online_orders', 'onlineOrdersPending']);
  if (rawPendingOnlineOrders > 0 && !kpiMap.has('pendingOnlineOrders')) {
    kpiMap.set('pendingOnlineOrders', {
      key: 'pendingOnlineOrders',
      label: 'Đơn hàng online chờ xử lý',
      value: rawPendingOnlineOrders,
    });
  }

  return {
    kpis: Array.from(kpiMap.values()),
    revenueTotal,
    previousRevenueTotal,
    revenueTarget: revenueTarget > 0 ? revenueTarget : null,
    revenueSeries: revenueSeries.length > 0 ? revenueSeries : revenueTotal > 0 ? [{ label: 'Tổng', value: revenueTotal }] : [],
    dailyRevenue: [],
    revenueSegments,
    operationStatus: normalizedOperationStatus,
    activeBranches,
    generatedAt: source?.generatedAt ?? source?.updatedAt ?? raw?.generatedAt,
    date: source?.date ?? raw?.date,
    isSample: Boolean(source?.isSample ?? source?.demo ?? raw?.isSample ?? raw?.demo),
  };
};

const fetchAllPaginatedItems = async <T,>(
  fetchPage: (page: number, limit: number) => Promise<{ items: T[]; meta: { totalPages?: number } }>,
  pageSize = 100,
) => {
  const firstPage = await fetchPage(1, pageSize);
  let items = firstPage.items ?? [];
  const totalPages = Math.max(1, Number(firstPage.meta?.totalPages ?? 1));

  if (totalPages > 1) {
    const pages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) => fetchPage(index + 2, pageSize)),
    );
    items = items.concat(...pages.flatMap((page) => page.items ?? []));
  }

  return items;
};

const fetchAllOnlineOrders = (query: Record<string, unknown>) =>
  fetchAllPaginatedItems<Order>((page, limit) => orderApi.list({ ...query, page, limit }));

const fetchAllPosOrders = (query: Record<string, unknown>) =>
  fetchAllPaginatedItems<PosOrderListItem>((page, limit) => posApi.list({ ...query, page, limit }));

const fetchAllReceipts = (query: Record<string, unknown>) =>
  fetchAllPaginatedItems<Receipt>((page, limit) => receiptApi.list({ ...query, page, limit }));

const getOnlineOrderProductIds = (orders: Order[]) =>
  orders.flatMap((order) => (order.items ?? []).map((item) => item.productId).filter(Boolean));

const getPosReceiptProductIds = (receipts: Receipt[]) =>
  receipts.flatMap((receipt) => (receipt.posOrder?.items ?? []).map((item) => item.productId).filter(Boolean) as string[]);

const buildProductIdsParam = (productIds: string[]) => Array.from(new Set(productIds.filter(Boolean))).join(',');

const countInventoryItems = async (query: Record<string, unknown>) => {
  const result = await inventoryApi.list({ ...query, page: 1, limit: 1 });
  return Number(result.meta?.total ?? 0);
};

const ONLINE_EXCLUDED_STATUSES = new Set(['CANCELLED', 'CANCELED', 'FAILED', 'REFUNDED']);

const isSuccessfulOnlineOrder = (order: Order) => {
  const status = String(order.status ?? '').toUpperCase();
  const paymentStatus = String(order.paymentStatus ?? '').toUpperCase();

  if (ONLINE_EXCLUDED_STATUSES.has(status) || ONLINE_EXCLUDED_STATUSES.has(paymentStatus)) {
    return false;
  }

  return paymentStatus === 'PAID' || status === 'CONFIRMED' || status === 'COMPLETED';
};

const isPendingOnlineOrder = (order: Order) => {
  const status = String(order.status ?? '').toUpperCase();
  const paymentStatus = String(order.paymentStatus ?? '').toUpperCase();

  if (ONLINE_EXCLUDED_STATUSES.has(status) || ONLINE_EXCLUDED_STATUSES.has(paymentStatus)) {
    return false;
  }

  return !isSuccessfulOnlineOrder(order);
};

const sumOnlineOrderRevenue = async (query: Record<string, unknown>): Promise<number> => {
  const pageSize = 100;
  const firstPage = await orderApi.list({ ...query, paymentStatus: 'PAID', page: 1, limit: pageSize });
  let total = firstPage.items.reduce((sum, order) => sum + Number(order.totalAmount ?? 0), 0);

  if (firstPage.meta.totalPages > 1) {
    const nextPages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) =>
        orderApi.list({ ...query, paymentStatus: 'PAID', page: index + 2, limit: pageSize }),
      ),
    );

    for (const page of nextPages) {
      total += page.items.reduce((sum, order) => sum + Number(order.totalAmount ?? 0), 0);
    }
  }

  return total;
};

const sumPosOrderRevenue = async (query: Record<string, unknown>): Promise<number> => {
  const pageSize = 100;
  const firstPage = await posApi.list({ ...query, status: 'COMPLETED', page: 1, limit: pageSize });
  let total = firstPage.items.reduce(
    (sum: number, order: any) => sum + Number(order.grandTotal ?? order.totalAmount ?? 0),
    0,
  );

  if (firstPage.meta.totalPages > 1) {
    const nextPages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) =>
        posApi.list({ ...query, status: 'COMPLETED', page: index + 2, limit: pageSize }),
      ),
    );

    for (const page of nextPages) {
      total += page.items.reduce(
        (sum: number, order: any) => sum + Number(order.grandTotal ?? order.totalAmount ?? 0),
        0,
      );
    }
  }

  return total;
};

const getRevenueAxisLabel = (point: DashboardRevenuePoint, index: number, filter: DashboardTimeFilter) => {
  const rawLabel = String(point.rawLabel ?? point.label ?? '').trim();
  if (point.date && !Number.isNaN(Date.parse(point.date))) return formatChartDateLabel(point.date, filter);
  const fallbackDate = new Date(filter.dateFrom || Date.now());
  fallbackDate.setDate(fallbackDate.getDate() + index);
  return rawLabel || formatChartDateLabel(fallbackDate, filter) || `P${index + 1}`;
};

const getReceiptTime = (receipt: Receipt) => receipt.issuedAt || receipt.createdAt;
const getReceiptCode = (receipt: Receipt) => receipt.receiptNo || receipt.code || receipt.id.slice(0, 8);
const getDashboardStatus = (row: any, staffView: boolean) => String(staffView ? row.paymentMethod || 'COMPLETED' : row.status || 'PENDING').toUpperCase();
const getPosDisplayCode = (item: PosOrderListItem) =>
  item.receipt?.code ||
  item.receipt?.receiptCode ||
  item.receipt?.receiptNo ||
  item.receiptCode ||
  item.orderNo ||
  item.orderCode ||
  item.posCode ||
  (item.id ? `POS-${item.id.slice(0, 8).toUpperCase()}` : 'POS');
const getPosReceiptId = (item: PosOrderListItem) => item.receiptId || item.receipt?.id;
const getPosAmountValue = (item: PosOrderListItem) =>
  Number(
    item.grandTotal ??
    item.totalAmount ??
    item.amount ??
    item.orderTotal ??
    item.receipt?.grandTotal ??
    item.receipt?.totalAmount ??
    item.receipt?.amount ??
    0,
  );
const normalizeRecentOnlineOrder = (item: Order): RecentDashboardOrder => ({
  id: item.id,
  code: item.orderNo || item.code || item.id,
  channel: 'ONLINE',
  customerName: item.customerName || item.customerPhone || '-',
  customerPhone: item.customerPhone,
  status: item.status || 'PENDING',
  totalAmount: Number(item.totalAmount || 0),
  createdAt: item.createdAt,
  detailPath: ROUTE_PATHS.ADMIN_ORDER_DETAIL.replace(':id', item.id),
  rawData: item,
});
const normalizeRecentPosOrder = (item: PosOrderListItem): RecentDashboardOrder => {
  const receiptId = getPosReceiptId(item);
  return {
    id: item.id || receiptId || getPosDisplayCode(item),
    code: getPosDisplayCode(item),
    channel: 'POS',
    customerName: item.customerName || item.cashierName || 'Khách lẻ',
    customerPhone: item.customerPhone,
    status: item.status || 'PENDING',
    totalAmount: getPosAmountValue(item),
    createdAt: item.createdAt || item.receipt?.createdAt || item.receipt?.issuedAt,
    detailPath: receiptId ? ROUTE_PATHS.POS_RECEIPT_DETAIL.replace(':id', receiptId) : undefined,
    rawData: item,
  };
};
const getOperationStatusClass = (status: 'ready' | 'pending' | 'no_data' | 'error') => {
  if (status === 'ready') return getStatusBadgeClassName('ACTIVE');
  if (status === 'pending') return getStatusBadgeClassName('PENDING');
  if (status === 'error') return getStatusBadgeClassName('FAILED');
  return getStatusBadgeClassName('UNKNOWN');
};

const getOperationStatusLabel = (status: 'ready' | 'pending' | 'no_data' | 'error') => {
  if (status === 'ready') return 'Hoạt động';
  if (status === 'pending') return 'Cần chú ý';
  if (status === 'error') return 'Lỗi';
  return 'Chưa có dữ liệu';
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

const DashboardPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common', 'dashboard']);
  const location = useLocation();
  const { selectedBranchId, branches } = useBranchContext();
  const { user, canAccessAdmin, hasPermission } = useAuth();
  const defaultDateTo = formatDateOnly(new Date());
  const defaultDateFrom = formatDateOnly(addDays(new Date(), -29));
  const [filters, setFilters] = useState<{ branchId: string; orderType: DashboardOrderType; timeFilter: DashboardTimeFilter }>({
    branchId: selectedBranchId || '',
    orderType: 'ALL',
    timeFilter: {
      dateFrom: defaultDateFrom,
      dateTo: defaultDateTo,
    },
  });
  const [chartGranularity, setChartGranularity] = useState<DashboardChartGranularity>('DAY');
  const [dashboardOverview, setDashboardOverview] = useState<DashboardOverviewState>(EMPTY_DASHBOARD_STATE);
  const [staffSession, setStaffSession] = useState<PosSessionSummary | null>(null);
  const [staffReceipts, setStaffReceipts] = useState<Receipt[]>([]);
  const [adminOrders, setAdminOrders] = useState<RecentDashboardOrder[]>([]);
  const [recentOrdersSearch, setRecentOrdersSearch] = useState('');
  const [recentOrdersFilter, setRecentOrdersFilter] = useState<RecentOrdersFilter>('ALL');
  const [recentOrdersPage, setRecentOrdersPage] = useState(1);
  const [isStaffShiftView, setIsStaffShiftView] = useState(false);
  const [activeRevenueDate, setActiveRevenueDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const roleCodes = useMemo(() => normalizeRoles(user?.roles), [user?.roles]);
  const shouldUseStaffShiftDashboard = useMemo(() => {
    if (!user || user.isSystemAdmin || canAccessAdmin()) return false;
    return (
      hasPermission('pos.access') ||
      roleCodes.includes('EMPLOYEE') ||
      roleCodes.includes('PHARMACIST') ||
      roleCodes.includes('STAFF')
    );
  }, [canAccessAdmin, hasPermission, roleCodes, user]);

  const effectiveBranchId = filters.branchId || selectedBranchId || user?.scope?.defaultBranchId || undefined;
  const timeRangeParams = useMemo(() => getTimeRangeParams(filters.timeFilter), [filters.timeFilter]);
  const dashboardRevenueQuery = useMemo(
    () => ({
      branchId: effectiveBranchId,
      ...timeRangeParams,
    }),
    [effectiveBranchId, timeRangeParams],
  );
  const dashboardOrderQuery = useMemo(
    () => ({
      branchId: effectiveBranchId,
    }),
    [effectiveBranchId],
  );
  
  const dashboardOrderTimeQuery = useMemo(
    () => ({
      ...dashboardOrderQuery,
      ...getInclusiveDateRangeParams(filters.timeFilter),
    }),
    [dashboardOrderQuery, filters.timeFilter],
  );

  useEffect(() => {
    if (filters.branchId) return;
    const nextBranchId = selectedBranchId || user?.scope?.defaultBranchId || branches.find((branch: any) => branch.isDefault)?.id || '';
    if (nextBranchId) {
      setFilters((current) => (current.branchId ? current : { ...current, branchId: nextBranchId }));
    }
  }, [branches, filters.branchId, selectedBranchId, user?.scope?.defaultBranchId]);

  const kpiByKey = useMemo(() => {
    const result = new Map<string, DashboardKpi>();
    dashboardOverview.kpis.forEach((item) => result.set(item.key, item));
    return result;
  }, [dashboardOverview.kpis]);

  const loadAdminDashboard = useCallback(async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayValue = formatDateOnly(yesterday);
    const yesterdayPosDateRange = {
      dateFrom: `${yesterdayValue}T00:00:00.000`,
      dateTo: `${yesterdayValue}T23:59:59.999`,
    };

    const [overviewRes, revenueOverview, posOrdersRes, yesterdayPosOrdersRes, branchPosRevenueTotal, branchOnlineRevenueTotal, yesterdayOnlineRevenueTotal, recentOrdersRes, pendingPrescriptionTotal, allOnlineOrders, allPosOrders, allPosReceipts] = await Promise.all([
      dashboardApi.overview(dashboardRevenueQuery),
      dashboardService.getRevenueOverview({
        branchId: effectiveBranchId,
        dateFrom: timeRangeParams.dateFrom,
        dateTo: timeRangeParams.dateTo,
      }),
      posApi.list({ page: 1, limit: 100, branchId: effectiveBranchId, status: 'COMPLETED', ...getInclusiveDateRangeParams(filters.timeFilter) }),
      posApi.list({ page: 1, limit: 100, branchId: effectiveBranchId, status: 'COMPLETED', ...yesterdayPosDateRange }),
      sumPosOrderRevenue({ branchId: effectiveBranchId, ...getInclusiveDateRangeParams(filters.timeFilter) }),
      sumOnlineOrderRevenue(dashboardOrderTimeQuery),
      sumOnlineOrderRevenue({ branchId: effectiveBranchId, ...yesterdayPosDateRange }),
      orderApi.list({ page: 1, limit: 20, ...dashboardOrderTimeQuery }),
      orderApi.countPrescriptionApprovalPending(dashboardOrderTimeQuery),
      fetchAllOnlineOrders(dashboardOrderTimeQuery),
      fetchAllPosOrders({ branchId: effectiveBranchId, ...getInclusiveDateRangeParams(filters.timeFilter) }),
      fetchAllReceipts({
        branchId: effectiveBranchId,
        issuedDateFrom: `${timeRangeParams.dateFrom}T00:00:00.000`,
        issuedDateTo: `${timeRangeParams.dateTo}T23:59:59.999`,
      }),
    ]);

    const normalizedOverview = buildDashboardState(overviewRes, branches);
    const isPosOnly = filters.orderType === 'POS';
    const isOnlineOnly = filters.orderType === 'ONLINE';
    const posRevenue = branchPosRevenueTotal;
    const onlineRevenue = branchOnlineRevenueTotal;
    const branchRevenueTotal = isPosOnly ? posRevenue : isOnlineOnly ? onlineRevenue : posRevenue + onlineRevenue;
    const yesterdayPosRevenue = (yesterdayPosOrdersRes.items ?? []).reduce(
      (sum: number, order: any) => sum + Number(order.grandTotal ?? 0),
      0,
    );
    const revenueTotal = branchRevenueTotal;
    const previousRevenueTotal = isPosOnly
      ? yesterdayPosRevenue
      : isOnlineOnly
        ? yesterdayOnlineRevenueTotal
        : yesterdayPosRevenue + yesterdayOnlineRevenueTotal;
    const posOrdersTotal = isOnlineOnly ? 0 : (posOrdersRes?.meta?.total ?? 0);
    const successfulOnlineOrdersTotal = allOnlineOrders.filter(isSuccessfulOnlineOrder).length;
    const processingOnlineOrdersTotal = allOnlineOrders.filter(isPendingOnlineOrder).length;
    const onlineOrdersTotalVisible = isPosOnly ? 0 : successfulOnlineOrdersTotal;
    const pendingOrdersTotalVisible = isPosOnly ? 0 : processingOnlineOrdersTotal;
    const pendingOnlineOrdersVisible = isPosOnly ? 0 : processingOnlineOrdersTotal;
    const pendingPrescriptionTotalVisible = isPosOnly ? 0 : pendingPrescriptionTotal;
    const filteredProductIds = buildProductIdsParam(
      isPosOnly
        ? getPosReceiptProductIds(allPosReceipts)
        : isOnlineOnly
          ? getOnlineOrderProductIds(allOnlineOrders)
          : [...getPosReceiptProductIds(allPosReceipts), ...getOnlineOrderProductIds(allOnlineOrders)],
    );
    const inventoryScopedQuery = {
      branchId: effectiveBranchId,
      ...(filteredProductIds ? { productIds: filteredProductIds } : {}),
    };
    const [lowStockTotal, outOfStockTotal, expiringTotal] = filteredProductIds
      ? await Promise.all([
          countInventoryItems({ ...inventoryScopedQuery, stockStatus: 'LOW_STOCK' }),
          countInventoryItems({ ...inventoryScopedQuery, stockStatus: 'OUT_OF_STOCK' }),
          countInventoryItems({
            ...inventoryScopedQuery,
            expiryDateFrom: `${timeRangeParams.dateFrom}T00:00:00.000`,
            expiryDateTo: `${timeRangeParams.dateTo}T23:59:59.999`,
          }),
        ])
      : [0, 0, 0];

    setDashboardOverview({
      ...normalizedOverview,
      revenueTotal,
      previousRevenueTotal,
      revenueTarget: revenueOverview.revenueTarget ?? normalizedOverview.revenueTarget,
      revenueSeries:
        revenueTotal > 0 && normalizedOverview.revenueSeries.length === 0
          ? [{ label: isOnlineOnly ? 'Online' : isPosOnly ? 'POS' : 'Tổng', value: revenueTotal }]
          : normalizedOverview.revenueSeries,
      dailyRevenue: revenueOverview.dailyRevenue.map((item) => ({
        ...item,
        label: formatChartDateLabel(item.date, filters.timeFilter),
        posRevenue: isOnlineOnly ? 0 : item.posRevenue,
        onlineRevenue: isPosOnly ? 0 : item.onlineRevenue,
        otherRevenue: 0,
        totalRevenue: (isOnlineOnly ? 0 : item.posRevenue) + (isPosOnly ? 0 : item.onlineRevenue),
      })),
      revenueSegments: [
        { key: 'pos', label: 'POS', value: isOnlineOnly ? 0 : posRevenue, color: 'purple' as const },
        { key: 'online', label: 'Online', value: isPosOnly ? 0 : onlineRevenue, color: 'teal' as const },
        { key: 'other', label: 'Khác', value: 0, color: 'amber' as const },
      ],
      kpis: [
        { key: 'todayRevenue', label: 'Doanh thu', value: revenueTotal },
        { key: 'posOrders', label: 'Đơn POS', value: posOrdersTotal },
        { key: 'onlineOrders', label: 'Đơn online thành công', value: onlineOrdersTotalVisible },
        { key: 'pendingOrders', label: 'Đơn online đang xử lý', value: pendingOrdersTotalVisible },
        { key: 'pendingPrescriptionApprovals', label: 'Đơn chờ duyệt thuốc', value: pendingPrescriptionTotalVisible },
        { key: 'lowStockProducts', label: 'Sản phẩm sắp hết hàng', value: lowStockTotal },
        { key: 'outOfStockProducts', label: 'Sản phẩm hết hàng', value: outOfStockTotal },
        { key: 'expiringBatches', label: 'Lô thuốc sắp hết hạn trong bộ lọc', value: expiringTotal },
      ],
      pendingOnlineOrdersTotal: pendingOnlineOrdersVisible,
    });
    const recentOnlineOrders = ((recentOrdersRes?.items ?? []) as Order[]).map(normalizeRecentOnlineOrder);
    const recentPosOrders = ((posOrdersRes?.items ?? []) as PosOrderListItem[]).map(normalizeRecentPosOrder);
    const mergedRecentOrders = [...recentOnlineOrders, ...recentPosOrders]
      .sort((left, right) => {
        const leftTime = new Date(left.createdAt || 0).getTime() || 0;
        const rightTime = new Date(right.createdAt || 0).getTime() || 0;
        return rightTime - leftTime;
      });

    setAdminOrders(mergedRecentOrders);
    setStaffSession(null);
    setStaffReceipts([]);
    setIsStaffShiftView(false);
    setActiveRevenueDate(null);
    setError(null);
  }, [branches, dashboardOrderQuery, dashboardRevenueQuery, effectiveBranchId, filters.orderType, filters.timeFilter, timeRangeParams]);

  const loadStaffShiftDashboard = useCallback(async () => {
    if (!user?.id) {
      setDashboardOverview(EMPTY_DASHBOARD_STATE);
      setStaffSession(null);
      setStaffReceipts([]);
      return;
    }

    let session: PosSessionSummary | null = null;
    try {
      session = await posSessionApi.current({ branchId: effectiveBranchId });
    } catch (currentSessionError) {
      if (!isNotFoundError(currentSessionError)) throw currentSessionError;
    }

    const latestSessions = await posSessionApi.list({
      page: 1,
      limit: 5,
      branchId: effectiveBranchId,
      cashierUserId: user.id,
    });

    const activeOrLatestSession = session ?? latestSessions.items?.[0] ?? null;
    const issuedDateFrom = activeOrLatestSession?.openedAt ? activeOrLatestSession.openedAt : undefined;
    const issuedDateTo = activeOrLatestSession?.closedAt ? activeOrLatestSession.closedAt : undefined;

    const receiptResult = await receiptApi.list({
      page: 1,
      limit: 100,
      branchId: effectiveBranchId,
      issuedByUserId: user.id,
      ...(issuedDateFrom ? { issuedDateFrom } : {}),
      ...(issuedDateTo ? { issuedDateTo } : {}),
    });

    const receipts = receiptResult.items ?? [];
    const shiftRevenue = receipts.reduce((sum, receipt) => sum + Number(receipt.totalAmount ?? 0), 0);
    const openingCash = Number(activeOrLatestSession?.openingCash ?? 0);

    setDashboardOverview({
      ...EMPTY_DASHBOARD_STATE,
      kpis: [
        { key: 'staffShiftRevenue', label: 'Doanh thu ca của tôi', value: shiftRevenue },
        { key: 'staffShiftReceipts', label: 'Hóa đơn trong ca', value: receipts.length },
        { key: 'staffShiftOpeningCash', label: 'Tiền đầu ca', value: openingCash },
        {
          key: 'staffShiftStatus',
          label: 'Trạng thái ca',
          value: activeOrLatestSession?.status === 'OPEN' ? 'Đang mở' : activeOrLatestSession ? 'Đã đóng' : 'Chưa mở ca',
        },
      ],
      revenueTotal: shiftRevenue,
      revenueSeries: receipts.length > 0 ? [{ label: 'Ca hiện tại', value: shiftRevenue }] : [],
      revenueSegments: [],
      activeBranches: 1,
      isSample: false,
      generatedAt: new Date().toISOString(),
      date: new Date().toISOString().slice(0, 10),
    });
    setAdminOrders([]);
    setStaffSession(activeOrLatestSession);
    setStaffReceipts(receipts);
    setIsStaffShiftView(true);
    setActiveRevenueDate(null);
    setError(null);
  }, [effectiveBranchId, user?.id]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (shouldUseStaffShiftDashboard) await loadStaffShiftDashboard();
      else await loadAdminDashboard();
    } catch (loadError) {
      setDashboardOverview(EMPTY_DASHBOARD_STATE);
      setStaffSession(null);
      setStaffReceipts([]);
      setAdminOrders([]);
      setIsStaffShiftView(shouldUseStaffShiftDashboard);
      setError(getErrorMessage(loadError) || t('admin:common.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [loadAdminDashboard, loadStaffShiftDashboard, shouldUseStaffShiftDashboard, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!location.pathname.startsWith(ROUTE_PATHS.POS)) return;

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
  }, [load, location.pathname]);

  const adminOrdersBasePath = ROUTE_PATHS.ADMIN_ORDERS;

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
          value: formatCurrencyVnd(toNumericValue(kpiByKey.get('todayRevenue')?.value)),
          hint: 'Xem danh sách đơn hàng →',
          color: 'success',
          icon: WalletCards,
          detailPath: adminOrdersBasePath,
        },
        {
          key: 'posOrders',
          label: 'Đơn POS',
          value: compactNumber(kpiByKey.get('posOrders')?.value || 0),
          hint: 'Xem đơn POS →',
          color: 'success',
          icon: ShoppingBag,
          detailPath: `${ROUTE_PATHS.ADMIN_ORDERS}?channel=POS`,
        },
        {
          key: 'onlineOrders',
          label: 'Đơn online thành công',
          value: compactNumber(kpiByKey.get('onlineOrders')?.value || 0),
          hint: 'Xem đơn online hoàn tất →',
          color: 'success',
          icon: Users,
          detailPath: `${ROUTE_PATHS.ADMIN_ORDERS}?channel=ONLINE`,
        },
        {
          key: 'pendingOrders',
          label: 'Đơn online đang xử lý',
          value: compactNumber(kpiByKey.get('pendingOrders')?.value || 0),
          hint: 'Xem đơn online đang xử lý →',
          color: 'warning',
          icon: Store,
          detailPath: `${ROUTE_PATHS.ADMIN_ORDERS}?channel=ONLINE`,
        },
        {
          key: 'pendingPrescriptionApprovals',
          label: 'Đơn chờ duyệt thuốc',
          value: compactNumber(kpiByKey.get('pendingPrescriptionApprovals')?.value || 0),
          hint: 'Xem đơn cần duyệt thuốc →',
          color: 'warning',
          icon: Users,
          detailPath: `${ROUTE_PATHS.ADMIN_ORDERS}?prescriptionStatus=PENDING`,
        },
        {
          key: 'lowStockProducts',
          label: 'Sản phẩm sắp hết hàng',
          value: compactNumber(kpiByKey.get('lowStockProducts')?.value || 0),
          hint: 'Xem tồn kho sắp hết →',
          color: 'warning',
          icon: WalletCards,
          detailPath: `${ROUTE_PATHS.ADMIN_INVENTORY}?stockStatus=LOW_STOCK`,
        },
        {
          key: 'outOfStockProducts',
          label: 'Sản phẩm hết hàng',
          value: compactNumber(kpiByKey.get('outOfStockProducts')?.value || 0),
          hint: 'Xem tồn kho hết hàng →',
          color: 'danger',
          icon: ShoppingBag,
          detailPath: `${ROUTE_PATHS.ADMIN_INVENTORY}?stockStatus=OUT_OF_STOCK`,
        },
        {
          key: 'expiringBatches',
          label: 'Lô thuốc sắp hết hạn trong bộ lọc',
          value: compactNumber(kpiByKey.get('expiringBatches')?.value || 0),
          hint: 'Xem lô sắp hết hạn theo bộ lọc →',
          color: 'danger',
          icon: Store,
          detailPath: `${ROUTE_PATHS.ADMIN_BATCHES}?expiryStatus=EXPIRING_SOON`,
        },
      ];

  const revenuePoints = dashboardOverview.revenueSeries.length > 0
    ? dashboardOverview.revenueSeries
    : buildRevenueFallbackSeries(filters.timeFilter);
  const hasRealRevenueSeries = dashboardOverview.revenueSeries.length > 0;
  const dailyRevenuePoints = dashboardOverview.dailyRevenue.length > 0
    ? dashboardOverview.dailyRevenue
    : buildRevenueFallbackSeries(filters.timeFilter).map((point) => ({
        date: point.date ? formatDateOnly(new Date(point.date)) : filters.timeFilter.dateFrom,
        label: point.label,
        posRevenue: 0,
        onlineRevenue: 0,
        otherRevenue: 0,
        totalRevenue: 0,
        orderCount: 0,
      }));
  const chartRevenuePoints = aggregateRevenueChartPoints(
    dailyRevenuePoints.map((point) => ({
      key: point.date,
      date: point.date,
      label: point.label,
      posRevenue: point.posRevenue,
      onlineRevenue: point.onlineRevenue,
      otherRevenue: point.otherRevenue,
      totalRevenue: point.totalRevenue,
      orderCount: point.orderCount,
    })),
    chartGranularity,
    filters.timeFilter,
  );
  const revenueTarget = dashboardOverview.revenueTarget;
  const maxTrendValue = Math.max(...revenuePoints.map((point) => point.value), revenueTarget ?? 0, 1);
  const dailyMaxRevenue = Math.max(...chartRevenuePoints.flatMap((point) => [point.posRevenue, point.onlineRevenue]), 0);
  const yAxisTicks = buildRevenueAxisTicks(dailyMaxRevenue);
  const yAxisTickLabels = [...yAxisTicks].sort((left, right) => right - left);
  const chartMaxValue = Math.max(yAxisTicks[yAxisTicks.length - 1] ?? 0, 1);
  const xAxisRotateLabels = chartRevenuePoints.length > 15;
  const isDenseDailyChart = chartRevenuePoints.length >= 25;
  const dailyChartMinWidth = Math.max(chartRevenuePoints.length * (isDenseDailyChart ? 26 : 34), 1000);
  const activeRevenuePoint = chartRevenuePoints.find((point) => point.date === activeRevenueDate) ?? null;
  const chartGranularityLabel =
    chartGranularity === 'DAY' ? 'ngày' : chartGranularity === 'MONTH' ? 'tháng' : 'năm';
  const revenueProgress = revenueTarget && revenueTarget > 0 ? (dashboardOverview.revenueTotal / revenueTarget) * 100 : null;
  const revenueBreakdown = useMemo(() => {
    const total = dashboardOverview.revenueSegments.reduce((sum, segment) => sum + segment.value, 0);
    if (total <= 0) return [];
    const items: RevenueBreakdownItem[] = dashboardOverview.revenueSegments.map((segment) => {
      const label = segment.label === 'POS' || segment.label === 'Online' ? segment.label : 'Khác';
      const color = label === 'POS' ? '#5b00e8' : label === 'Online' ? '#2aa89e' : '#ffb800';
      return {
        key: segment.key,
        label,
        value: segment.value,
        percent: total > 0 ? (segment.value / total) * 100 : 0,
        color,
      };
    });
    const bucketOrder: RevenueBreakdownItem['label'][] = ['POS', 'Online', 'Khác'];
    return bucketOrder
      .filter((bucket) => items.some((item) => item.label === bucket) || total > 0)
      .map((bucket) => items.find((item) => item.label === bucket) ?? {
        key: bucket.toLowerCase(),
        label: bucket,
        value: 0,
        percent: 0,
        color: bucket === 'POS' ? '#5b00e8' : bucket === 'Online' ? '#2aa89e' : '#ffb800',
      });
  }, [dashboardOverview.revenueSegments]);
  const filteredAdminOrders = useMemo(() => {
    const keyword = stripDiacritics(recentOrdersSearch.trim());

    return adminOrders.filter((row) => {
      const matchesFilter = recentOrdersFilter === 'ALL' || row.channel === recentOrdersFilter;
      if (!matchesFilter) return false;
      if (!keyword) return true;

      const haystack = stripDiacritics(
        [
          row.code,
          row.customerName,
          row.status,
          row.customerPhone,
          row.channel,
        ]
          .filter(Boolean)
          .join(' '),
      );
      return haystack.includes(keyword);
    });
  }, [adminOrders, recentOrdersFilter, recentOrdersSearch]);

  const recentOrdersPageSize = 10;
  const filteredTableRows = isStaffShiftView ? staffReceipts : filteredAdminOrders;
  const recentOrdersTotal = filteredTableRows.length;
  const recentOrdersTotalPages = Math.max(1, Math.ceil(recentOrdersTotal / recentOrdersPageSize));
  const tableRows = useMemo(() => {
    const startIndex = (recentOrdersPage - 1) * recentOrdersPageSize;
    return filteredTableRows.slice(startIndex, startIndex + recentOrdersPageSize);
  }, [filteredTableRows, recentOrdersPage]);

  useEffect(() => {
    setRecentOrdersPage(1);
  }, [isStaffShiftView, recentOrdersFilter, recentOrdersSearch, filters.branchId, filters.orderType, filters.timeFilter.dateFrom, filters.timeFilter.dateTo]);

  useEffect(() => {
    if (recentOrdersPage > recentOrdersTotalPages) {
      setRecentOrdersPage(recentOrdersTotalPages);
    }
  }, [recentOrdersPage, recentOrdersTotalPages]);

  useEffect(() => {
    setActiveRevenueDate(null);
  }, [chartGranularity, filters.timeFilter.dateFrom, filters.timeFilter.dateTo]);

  const hasRevenueBreakdown = revenueBreakdown.length > 0;
  const operationalSuggestions = useMemo<OperationalSuggestion[]>(() => {
    const pendingOrders = toNumericValue(dashboardOverview.pendingOnlineOrdersTotal ?? kpiByKey.get('pendingOrders')?.value);
    const pendingPrescriptionApprovals = toNumericValue(kpiByKey.get('pendingPrescriptionApprovals')?.value);
    const lowStockProducts = toNumericValue(kpiByKey.get('lowStockProducts')?.value);
    const expiringBatches = toNumericValue(kpiByKey.get('expiringBatches')?.value);
    const todayRevenue = dashboardOverview.revenueTotal;
    const yesterdayRevenue = dashboardOverview.previousRevenueTotal;
    const revenueDropPercent = yesterdayRevenue > 0 ? Math.max(((yesterdayRevenue - todayRevenue) / yesterdayRevenue) * 100, 0) : 0;

    const suggestions: OperationalSuggestion[] = [
      ...(pendingOrders > 0
        ? [{
            key: 'pending-orders',
            title: `${compactNumber(pendingOrders)} đơn online đang chờ xử lý`,
            description: 'Mở danh sách đơn hàng để xác nhận hoặc tiếp tục xử lý.',
            priority: 100,
            color: 'danger' as const,
            detailPath: ROUTE_PATHS.ADMIN_ORDERS,
          }]
        : []),
      ...(pendingPrescriptionApprovals > 0
        ? [{
            key: 'pending-prescription',
            title: `${compactNumber(pendingPrescriptionApprovals)} đơn cần duyệt thuốc`,
            description: 'Các đơn có toa thuốc đang chờ xác nhận.',
            priority: 95,
            color: 'warning' as const,
            detailPath: ROUTE_PATHS.ADMIN_ORDERS,
          }]
        : []),
      ...(lowStockProducts > 0
        ? [{
            key: 'low-stock',
            title: `${compactNumber(lowStockProducts)} sản phẩm dưới mức tồn kho tối thiểu`,
            description: 'Kiểm tra kho để bổ sung trước khi hết hàng.',
            priority: 90,
            color: 'warning' as const,
            detailPath: ROUTE_PATHS.ADMIN_INVENTORY,
          }]
        : []),
      ...(expiringBatches > 0
        ? [{
            key: 'expiring-batches',
            title: `${compactNumber(expiringBatches)} lô thuốc sắp hết hạn trong bộ lọc hiện tại`,
            description: 'Ưu tiên xử lý theo FEFO trong phạm vi bộ lọc đang xem.',
            priority: 85,
            color: 'danger' as const,
            detailPath: ROUTE_PATHS.ADMIN_BATCHES,
          }]
        : []),
      ...(yesterdayRevenue > 0 && revenueDropPercent > 0
        ? [{
            key: 'revenue-drop',
            title: `Doanh thu hôm nay thấp hơn hôm qua ${revenueDropPercent.toFixed(0)}%`,
            description: 'Kiểm tra kênh bán, đơn chờ xử lý và lưu lượng thanh toán.',
            priority: 70,
            color: 'neutral' as const,
            detailPath: adminOrdersBasePath,
          }]
        : []),
    ];

    return suggestions.sort((left, right) => right.priority - left.priority);
  }, [adminOrdersBasePath, dashboardOverview.pendingOnlineOrdersTotal, dashboardOverview.previousRevenueTotal, dashboardOverview.revenueTotal, kpiByKey]);
  const hasHealthCheck = dashboardOverview.operationStatus.length > 0 && hasHealthCheckLabels(dashboardOverview.operationStatus);
  const pendingOrdersCount = toNumericValue(dashboardOverview.pendingOnlineOrdersTotal ?? kpiByKey.get('pendingOrders')?.value);
  const lowStockCount = toNumericValue(kpiByKey.get('lowStockProducts')?.value);
  const expiringCount = toNumericValue(kpiByKey.get('expiringBatches')?.value);
  const isDashboardEmpty =
    !isStaffShiftView &&
    dashboardOverview.revenueTotal === 0 &&
    dashboardOverview.kpis.every((item) => toNumericValue(item.value) === 0) &&
    revenueBreakdown.length === 0 &&
    operationalSuggestions.length === 0 &&
    !hasHealthCheck;
  const branchOptions = [
    { value: '', label: 'Tất cả chi nhánh' },
    ...branches.map((branch: any) => ({
      value: branch.id,
      label: branch.name ? `${branch.name} (${branch.code || branch.id})` : branch.code || branch.id,
    })),
  ];
  const orderTypeOptions: Array<{ value: DashboardOrderType; label: string }> = [
    { value: 'ALL', label: 'Tất cả loại đơn' },
    { value: 'POS', label: 'POS' },
    { value: 'ONLINE', label: 'Online' },
  ];
  const chartGranularityOptions: Array<{ value: DashboardChartGranularity; label: string }> = [
    { value: 'DAY', label: 'Ngày' },
    { value: 'MONTH', label: 'Tháng' },
    { value: 'YEAR', label: 'Năm' },
  ];

  if (loading) {
    return (
      <div data-testid="dashboard-page" className="dashboard-modern">
        <div className="dashboard-modern__header">
          <div>
            <LoadingState className="mb-3 h-8 w-72" />
            <LoadingState className="h-4 w-96" />
          </div>
          <div className="dashboard-modern__filters">
            <LoadingState variant="card" className="h-16 w-40" />
            <LoadingState variant="card" className="h-16 w-40" />
            <LoadingState variant="card" className="h-16 w-40" />
          </div>
        </div>
        <div className="dashboard-modern__stats">
          {Array.from({ length: 8 }).map((_, index) => (
            <LoadingState key={index} variant="card" className="h-28" />
          ))}
        </div>
        <div className="dashboard-modern__main-grid">
          <LoadingState variant="card" className="min-h-[360px]" />
          <LoadingState variant="card" className="min-h-[360px]" />
        </div>
        <div className="dashboard-modern__bottom-grid">
          <LoadingState variant="card" className="min-h-[170px]" />
          <LoadingState variant="card" className="min-h-[170px]" />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page" className="dashboard-modern">
      <div className="dashboard-modern__header">
        <div>
          <h1>{isStaffShiftView ? 'Dashboard nhân viên' : 'Dashboard admin'}</h1>
          <p>{isStaffShiftView ? 'Tổng quan ca làm việc và hóa đơn của chính nhân viên' : 'Tổng quan doanh thu, đơn hàng và vận hành hệ thống'}</p>
        </div>
          <div className="dashboard-modern__filters">
            {!isStaffShiftView && (
              <label className="dashboard-filter-field">
                <span>Chi nhánh</span>
                <select
                  value={filters.branchId}
                onChange={(event) => setFilters((current) => ({ ...current, branchId: event.target.value }))}
              >
                {branchOptions.map((option) => (
                  <option key={option.value || 'ALL'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              </label>
            )}
            <label className="dashboard-filter-field">
              <span>Loại đơn</span>
              <select
                value={filters.orderType}
              onChange={(event) =>
                setFilters((current) => ({ ...current, orderType: event.target.value as DashboardOrderType }))
              }
            >
              {orderTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              </select>
            </label>
            <label className="dashboard-filter-field">
              <span>Xem theo</span>
              <select
                value={chartGranularity}
                onChange={(event) => setChartGranularity(event.target.value as DashboardChartGranularity)}
              >
                {chartGranularityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="dashboard-filter-field dashboard-filter-field--range">
              <span>Thời gian</span>
              <div className="dashboard-date-range">
                <input
                  type={chartGranularity === 'MONTH' ? 'month' : 'date'}
                  value={
                    chartGranularity === 'MONTH'
                      ? getMonthInputValue(filters.timeFilter.dateFrom)
                      : filters.timeFilter.dateFrom
                  }
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setFilters((current) => {
                      if (chartGranularity === 'MONTH') {
                        const nextMonth = getMonthBounds(nextValue);
                        if (!nextMonth) return current;
                        const currentToMonth = getMonthInputValue(current.timeFilter.dateTo);
                        const currentToBounds = currentToMonth ? getMonthBounds(currentToMonth) : null;
                        const nextDateTo =
                          !currentToBounds || nextMonth.dateFrom > currentToBounds.dateTo
                            ? nextMonth.dateTo
                            : current.timeFilter.dateTo;
                        return {
                          ...current,
                          timeFilter: {
                            ...current.timeFilter,
                            dateFrom: nextMonth.dateFrom,
                            dateTo: nextDateTo,
                          },
                        };
                      }

                      const newDateFrom = nextValue;
                      const newDateTo =
                        !current.timeFilter.dateTo || newDateFrom > current.timeFilter.dateTo
                          ? newDateFrom
                          : current.timeFilter.dateTo;
                      return {
                        ...current,
                        timeFilter: {
                          ...current.timeFilter,
                          dateFrom: newDateFrom,
                          dateTo: newDateTo,
                        },
                      };
                    });
                  }}
                />
                <span>đến</span>
                <input
                  type={chartGranularity === 'MONTH' ? 'month' : 'date'}
                  value={
                    chartGranularity === 'MONTH'
                      ? getMonthInputValue(filters.timeFilter.dateTo)
                      : filters.timeFilter.dateTo
                  }
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setFilters((current) => {
                      if (chartGranularity === 'MONTH') {
                        const nextMonth = getMonthBounds(nextValue);
                        if (!nextMonth) return current;
                        const currentFromMonth = getMonthInputValue(current.timeFilter.dateFrom);
                        const currentFromBounds = currentFromMonth ? getMonthBounds(currentFromMonth) : null;
                        const nextDateFrom =
                          !currentFromBounds || nextMonth.dateFrom < currentFromBounds.dateFrom
                            ? nextMonth.dateFrom
                            : current.timeFilter.dateFrom;
                        return {
                          ...current,
                          timeFilter: {
                            ...current.timeFilter,
                            dateFrom: nextDateFrom,
                            dateTo: nextMonth.dateTo,
                          },
                        };
                      }

                      const newDateTo = nextValue;
                      const newDateFrom =
                        !current.timeFilter.dateFrom || newDateTo < current.timeFilter.dateFrom
                          ? newDateTo
                          : current.timeFilter.dateFrom;
                      return {
                        ...current,
                        timeFilter: {
                          ...current.timeFilter,
                          dateFrom: newDateFrom,
                          dateTo: newDateTo,
                        },
                      };
                    });
                  }}
                />
              </div>
            </label>
            <AppButton className="dashboard-filter-action" data-testid="dashboard-refresh-button" onClick={() => void load()}>
              Làm mới
            </AppButton>
          </div>
      </div>

      {error && <ErrorState title="Không tải được dashboard" message={error} retry={() => void load()} className="mb-4" />}

      {!error && isDashboardEmpty && (
        <EmptyState
          title="Chưa có dữ liệu trong bộ lọc này"
          description="Hãy nới rộng bộ lọc thời gian hoặc kiểm tra nguồn dữ liệu để dashboard hiển thị chi tiết hơn."
          className="mb-4"
        />
      )}

      <div className="dashboard-modern__stats">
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
                <small>{card.hint}</small>
              </div>
              <span className="dashboard-stat__icon">
                <Icon size={22} />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="dashboard-modern__main-grid">
        <section className="dashboard-panel dashboard-panel--wide">
          <div className="dashboard-panel__head">
            <div>
              <h2>{isStaffShiftView ? 'Doanh thu theo ca' : `Doanh thu theo ${chartGranularityLabel}`}</h2>
              <p>
                {isStaffShiftView
                  ? 'Chỉ tính hóa đơn của nhân viên hiện tại'
                  : `Dữ liệu doanh thu theo từng ${chartGranularityLabel} trong khoảng thời gian đã chọn`}
              </p>
            </div>
            <div className="dashboard-panel__actions">
              <Download size={18} />
              <Printer size={18} />
            </div>
          </div>
          <div className="dashboard-revenue">
            <div className="dashboard-revenue__summary">
              <div className="dashboard-revenue__metric">
                <span>Doanh thu thực tế</span>
                <strong>{formatCurrencyVnd(dashboardOverview.revenueTotal)}</strong>
              </div>
              <div className="dashboard-revenue__metric">
                <span>Mục tiêu</span>
                <strong className="dashboard-revenue__goal">
                  {revenueTarget && revenueTarget > 0 ? formatCurrencyVnd(revenueTarget) : '—'}
                </strong>
              </div>
              <div className="dashboard-revenue__metric">
                <span>Tiến độ</span>
                <strong className={revenueProgress !== null ? 'dashboard-revenue__progress-value' : undefined}>
                  {revenueProgress !== null ? `${formatPercentDisplay(revenueProgress)}%` : '—'}
                </strong>
                {revenueProgress !== null && (
                  <div className="dashboard-revenue__progress">
                    <span style={{ width: `${Math.min(revenueProgress, 100)}%` }} />
                  </div>
                )}
              </div>
              <div className="dashboard-revenue__legend">
                <span><i className="dashboard-revenue__legend-swatch--pos" /> POS</span>
                <span><i className="dashboard-revenue__legend-swatch--online" /> Online</span>
              </div>
              {!dashboardOverview.dailyRevenue.some((item) => item.totalRevenue > 0) && (
                <span className="dashboard-revenue__empty-note">
                  Chưa phát sinh doanh thu trong khoảng thời gian này. Biểu đồ vẫn giữ đủ ngày để bạn dễ theo dõi.
                </span>
              )}
              <span>Khoảng thời gian</span>
              <div className="dashboard-revenue__range">
                <strong>Từ ngày {formatDisplayDate(filters.timeFilter.dateFrom)}</strong>
                <strong>Đến ngày {formatDisplayDate(filters.timeFilter.dateTo)}</strong>
              </div>
            </div>
            <div className="dashboard-revenue__chart">
              {dashboardOverview.isSample && <div className="dashboard-modern__warning">Dữ liệu mẫu. Cần thay bằng dữ liệu thật từ API.</div>}
              {isStaffShiftView ? (
                <div className="dashboard-bars" aria-label="Biểu đồ doanh thu">
                  {revenuePoints.map((point, index) => (
                    <div key={`${point.label}-${index}`} className="dashboard-bars__group">
                      <div
                        className="dashboard-bars__bar"
                        style={{ height: `${Math.max((point.value / maxTrendValue) * 78, 8)}%` }}
                        title={`${point.label}: ${formatCurrencyVnd(point.value)}`}
                      />
                      <span>{point.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-daily-chart" aria-label={`Biểu đồ doanh thu theo ${chartGranularityLabel}`}>
                  <span className="dashboard-daily-chart__axis-title">Doanh thu (đ)</span>
                  <div className="dashboard-daily-chart__plot">
                    <div
                      className="dashboard-daily-chart__y-axis"
                    >
                      {yAxisTickLabels.map((tick) => (
                        <span key={tick}>{formatNumberVnd(tick)}</span>
                      ))}
                    </div>
                    <div className="dashboard-daily-chart__body">
                      <div
                        className={`dashboard-daily-chart__canvas${isDenseDailyChart ? ' dashboard-daily-chart__canvas--dense' : ''}`}
                        style={{ minWidth: `${dailyChartMinWidth}px` }}
                      >
                        {yAxisTickLabels.map((tick) => (
                          <div
                            key={tick}
                            className="dashboard-daily-chart__grid-line"
                            style={{ height: `${100 / Math.max(yAxisTicks.length, 1)}%` }}
                          />
                        ))}
                        <div
                          className={`dashboard-daily-chart__bars${xAxisRotateLabels ? ' dashboard-daily-chart__bars--rotate' : ''}${isDenseDailyChart ? ' dashboard-daily-chart__bars--dense' : ''}`}
                          style={{ gridTemplateColumns: `repeat(${chartRevenuePoints.length}, minmax(0, 1fr))` }}
                        >
                          {chartRevenuePoints.map((point) => (
                            <div
                              key={point.date}
                              className={`dashboard-daily-chart__group${activeRevenuePoint?.date === point.date ? ' is-active' : ''}`}
                              onMouseEnter={() => setActiveRevenueDate(point.date)}
                              onMouseLeave={() => setActiveRevenueDate((current) => (current === point.date ? null : current))}
                            >
                              <div className="dashboard-daily-chart__columns">
                                <div
                                  className="dashboard-daily-chart__bar dashboard-daily-chart__bar--pos"
                                  style={{ height: `${(point.posRevenue / chartMaxValue) * 100}%` }}
                                />
                                <div
                                  className="dashboard-daily-chart__bar dashboard-daily-chart__bar--online"
                                  style={{ height: `${(point.onlineRevenue / chartMaxValue) * 100}%` }}
                                />
                              </div>
                              <span className="dashboard-daily-chart__label">{point.label}</span>
                              {activeRevenuePoint?.date === point.date && (
                                <div className="dashboard-revenue-tooltip" role="tooltip">
                                  <strong>{formatDayMonthLabel(point.date, chartGranularity)}</strong>
                                  <span><i className="dashboard-revenue-tooltip__dot dashboard-revenue-tooltip__dot--pos" />POS: {formatCurrencyVnd(point.posRevenue)}</span>
                                  <span><i className="dashboard-revenue-tooltip__dot dashboard-revenue-tooltip__dot--online" />Online: {formatCurrencyVnd(point.onlineRevenue)}</span>
                                  <span className="dashboard-revenue-tooltip__total">Tổng: {formatCurrencyVnd(point.totalRevenue)}</span>
                                  <span>Số đơn: {formatNumberVnd(point.orderCount)}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="dashboard-daily-chart__legend">
                    <span><i className="dashboard-revenue__legend-swatch--pos" /> POS</span>
                    <span><i className="dashboard-revenue__legend-swatch--online" /> Online</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel__head">
            <div>
              <h2>{isStaffShiftView ? 'Nguồn thanh toán' : 'Phân khúc doanh thu'}</h2>
              <p>{isStaffShiftView ? 'Theo hóa đơn trong ca' : 'Chung nguồn dữ liệu với card doanh thu'}</p>
            </div>
            <MoreVertical size={18} />
          </div>
          {hasRevenueBreakdown ? (
            <div className="dashboard-donut">
              <div
                className="dashboard-donut__chart"
                style={{
                  background:
                    revenueBreakdown.length > 0
                      ? `conic-gradient(${revenueBreakdown
                          .map((segment, index) => {
                            const start = revenueBreakdown
                              .slice(0, index)
                              .reduce((sum, item) => sum + item.percent, 0);
                            const end = start + segment.percent;
                            return `${segment.color} ${start}% ${end}%`;
                          })
                          .join(', ')})`
                      : undefined,
                }}
              >
                <div className="dashboard-donut__center">
                  <strong>{formatCurrencyVnd(dashboardOverview.revenueTotal)}</strong>
                  <span>Tổng doanh thu</span>
                </div>
              </div>
              <div className="dashboard-donut__legend">
                {revenueBreakdown.map((segment) => (
                  <span key={segment.key}>
                    <i style={{ background: segment.color }} />
                    {segment.label}: {formatCurrencyVnd(segment.value)} - {segment.percent.toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="Chưa có phân khúc doanh thu"
              description="API dashboard hiện chưa trả về dữ liệu phân khúc hoặc đang bị lọc quá hẹp."
            />
          )}
        </section>
      </div>

      <section className="dashboard-panel">
        <div className="dashboard-panel__head">
          <div>
            <h2>{isStaffShiftView ? 'Hóa đơn trong ca của tôi' : 'Đơn hàng gần đây'}</h2>
            <p>{isStaffShiftView ? 'Không hiển thị dữ liệu của nhân viên khác' : 'Danh sách theo bộ lọc hiện tại'}</p>
          </div>
          {isStaffShiftView ? (
            <input
              className="dashboard-table-search"
              placeholder="Tìm kiếm..."
              value={recentOrdersSearch}
              onChange={(event) => setRecentOrdersSearch(event.target.value)}
            />
          ) : (
            <div className="dashboard-table-toolbar">
              <select
                className="dashboard-table-filter"
                value={recentOrdersFilter}
                onChange={(event) => setRecentOrdersFilter(event.target.value as RecentOrdersFilter)}
              >
                <option value="ALL">Tất cả</option>
                <option value="POS">POS</option>
                <option value="ONLINE">Online</option>
              </select>
              <input
                className="dashboard-table-search"
                placeholder="Tìm kiếm..."
                value={recentOrdersSearch}
                onChange={(event) => setRecentOrdersSearch(event.target.value)}
              />
            </div>
          )}
        </div>
        {tableRows.length === 0 ? (
          <EmptyState title="Chưa có dữ liệu" description="Dữ liệu sẽ xuất hiện sau khi phát sinh đơn/hóa đơn." />
        ) : (
          <>
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Thời gian</th>
                    <th>Khách hàng / Thu ngân</th>
                    <th>Trạng thái</th>
                    <th className="text-right">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        {isStaffShiftView || !row.detailPath ? (
                          isStaffShiftView ? getReceiptCode(row) : row.code
                        ) : (
                          <Link to={row.detailPath} className="dashboard-table-link">
                            {row.code}
                          </Link>
                        )}
                      </td>
                      <td>{formatDateTime(isStaffShiftView ? getReceiptTime(row) : row.createdAt)}</td>
                      <td>{isStaffShiftView ? user?.fullName || user?.username || '-' : row.customerName}</td>
                      <td>
                        {(() => {
                          const status = getDashboardStatus(row, isStaffShiftView);
                          return (
                          <span className={`dashboard-status ${getStatusBadgeClassName(status)}`}>
                            {formatDashboardStatus(status)}
                          </span>
                          );
                        })()}
                      </td>
                      <td className="text-right">{formatCurrencyVnd(row.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {recentOrdersTotal > recentOrdersPageSize ? (
              <AppPagination
                page={recentOrdersPage}
                total={recentOrdersTotal}
                limit={recentOrdersPageSize}
                totalPages={recentOrdersTotalPages}
                onPageChange={setRecentOrdersPage}
              />
            ) : null}
          </>
        )}
      </section>

      <div className="dashboard-modern__bottom-grid">
        <section className="dashboard-panel dashboard-note">
          <div className="dashboard-note__content">
            <h2>{isStaffShiftView ? 'Thông tin ca' : 'Gợi ý vận hành'}</h2>
            <p>
              {isStaffShiftView
                ? `Mã ca: ${staffSession?.id || '-'} · Trạng thái: ${staffSession?.status || 'Chưa mở ca'}`
                : `Báo cáo tạo lúc: ${formatDateTime(dashboardOverview.generatedAt)}`}
            </p>
            {!isStaffShiftView && operationalSuggestions.length > 0 ? (
              <div className="dashboard-notes">
                {operationalSuggestions.map((suggestion) => {
                  const Wrapper = Link;
                  return (
                    <Wrapper
                      key={suggestion.key}
                      to={suggestion.detailPath}
                      className={`dashboard-note-item dashboard-note-item--${suggestion.color}`}
                    >
                      <strong>{suggestion.title}</strong>
                      <span>{suggestion.description}</span>
                    </Wrapper>
                  );
                })}
              </div>
            ) : !isStaffShiftView ? (
              <div className="dashboard-notes">
                <div className="dashboard-note-item dashboard-note-item--neutral">
                  <strong>Chưa có cảnh báo</strong>
                  <span>Hệ thống chưa ghi nhận việc cần xử lý ngay.</span>
                </div>
              </div>
            ) : null}
          </div>
        </section>
        <section className="dashboard-panel dashboard-storage">
          <div className="dashboard-storage__content">
            <h2>{isStaffShiftView ? 'Phạm vi dữ liệu' : hasHealthCheck ? 'Tình trạng hệ thống' : 'Tình trạng vận hành'}</h2>
            <p>
              {isStaffShiftView
                ? 'Dữ liệu đã được lọc theo nhân viên và ca làm việc.'
                : hasHealthCheck
                  ? 'Các dịch vụ hạ tầng đang được tổng hợp từ health check thật.'
                  : 'Hiển thị trạng thái dữ liệu nghiệp vụ thay vì health check chung chung.'}
            </p>
            {isStaffShiftView ? (
              <div className="dashboard-storage__bar">
                <span style={{ width: '52%' }} />
              </div>
            ) : hasHealthCheck ? (
              <div className="dashboard-ops">
                {dashboardOverview.operationStatus.map((item) => (
                  <div key={item.key} className="dashboard-op-item">
                    <div className="dashboard-op-item__head">
                      <strong>{item.label}</strong>
                      <span className={`dashboard-status ${getOperationStatusClass(item.status)}`}>
                        {getOperationStatusLabel(item.status)}
                      </span>
                    </div>
                    {item.message && <p>{item.message}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="dashboard-ops">
                {[
                  {
                    label: 'Dữ liệu đơn hàng',
                    status: pendingOrdersCount > 0 ? 'pending' : 'ready',
                    message: pendingOrdersCount > 0 ? `${compactNumber(pendingOrdersCount)} đơn cần xử lý` : 'Bình thường',
                  },
                  {
                    label: 'Dữ liệu thanh toán',
                    status: 'ready',
                    message: 'Bình thường',
                  },
                  {
                    label: 'Dữ liệu tồn kho',
                    status: lowStockCount > 0 || expiringCount > 0 ? 'pending' : 'ready',
                    message:
                      lowStockCount > 0 || expiringCount > 0
                        ? `${compactNumber(lowStockCount)} sản phẩm tồn thấp, ${compactNumber(expiringCount)} lô sắp hết hạn`
                        : 'Bình thường',
                  },
                ].map((item) => (
                  <div key={item.label} className="dashboard-op-item">
                    <div className="dashboard-op-item__head">
                      <strong>{item.label}</strong>
                      <span className={`dashboard-status ${getOperationStatusClass(item.status as any)}`}>
                        {getOperationStatusLabel(item.status as any)}
                      </span>
                    </div>
                    <p>{item.message}</p>
                  </div>
                ))}
                <div className="dashboard-op-item dashboard-op-item--muted">
                  <div className="dashboard-op-item__head">
                    <strong>Cập nhật gần nhất</strong>
                  </div>
                  <p>{formatDateTime(dashboardOverview.generatedAt)}</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;


