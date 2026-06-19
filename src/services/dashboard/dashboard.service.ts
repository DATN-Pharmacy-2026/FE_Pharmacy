import apiClient from '@services/api/api-client';
import { unwrapResponse } from '@services/api/response-normalizer';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { posApi } from '@services/operation/operation.api';
import type { PosOrderListItem } from '@services/operation/operation.types';
import type {
  DashboardDailyRevenueItem,
  DashboardOverview,
  DashboardOverviewParams,
  DashboardRevenueOverview,
  DashboardRevenueOverviewParams,
  DashboardRevenueSummary,
} from './dashboard.types';

const PAGE_SIZE = 100;
const EXCLUDED_REVENUE_STATUSES = new Set(['CANCELLED', 'CANCELED', 'FAILED', 'REFUNDED']);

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

const buildDateRange = (dateFrom: string, dateTo: string) => {
  const from = new Date(`${dateFrom}T00:00:00`);
  const to = new Date(`${dateTo}T00:00:00`);
  const days: Array<{ date: string; label: string }> = [];

  for (let current = new Date(from); current <= to; current.setDate(current.getDate() + 1)) {
    const snapshot = new Date(current);
    days.push({
      date: formatDateOnly(snapshot),
      label: formatShortDate(snapshot),
    });
  }

  return days;
};

const toNumber = (value: unknown) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value.replace(/[^\d.-]/g, '')) || 0;
  return 0;
};

const getOrderAmount = (order: Order) => toNumber(order.totalAmount);

const getPosOrderAmount = (order: PosOrderListItem) =>
  toNumber(order.grandTotal ?? order.totalAmount ?? order.amount ?? order.orderTotal);

const getPosOrderDate = (order: PosOrderListItem) =>
  order.receipt?.issuedAt ??
  order.payments?.find((payment) => String(payment.status ?? payment.paymentStatus ?? '').toUpperCase() === 'PAID')?.paidAt ??
  order.createdAt;

const isOnlineRevenueOrder = (order: Order) => {
  const status = String(order.status ?? '').toUpperCase();
  const paymentStatus = String(order.paymentStatus ?? '').toUpperCase();

  if (EXCLUDED_REVENUE_STATUSES.has(status) || EXCLUDED_REVENUE_STATUSES.has(paymentStatus)) {
    return false;
  }

  return paymentStatus === 'PAID' || status === 'CONFIRMED' || status === 'COMPLETED';
};

const fetchAllOnlineOrders = async (params: DashboardRevenueOverviewParams) => {
  const firstPage = await orderApi.list({
    branchId: params.branchId ?? undefined,
    dateFrom: `${params.dateFrom}T00:00:00.000`,
    dateTo: `${params.dateTo}T23:59:59.999`,
    page: 1,
    limit: PAGE_SIZE,
  });

  let items = firstPage.items;

  if (firstPage.meta.totalPages > 1) {
    const pages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) =>
        orderApi.list({
          branchId: params.branchId ?? undefined,
          dateFrom: `${params.dateFrom}T00:00:00.000`,
          dateTo: `${params.dateTo}T23:59:59.999`,
          page: index + 2,
          limit: PAGE_SIZE,
        }),
      ),
    );

    items = items.concat(...pages.flatMap((page) => page.items));
  }

  return items;
};

const fetchAllPosOrders = async (params: DashboardRevenueOverviewParams) => {
  const firstPage = await posApi.list({
    branchId: params.branchId ?? undefined,
    status: 'COMPLETED',
    dateFrom: `${params.dateFrom}T00:00:00.000`,
    dateTo: `${params.dateTo}T23:59:59.999`,
    page: 1,
    limit: PAGE_SIZE,
  });

  let items = firstPage.items as PosOrderListItem[];

  if (firstPage.meta.totalPages > 1) {
    const pages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) =>
        posApi.list({
          branchId: params.branchId ?? undefined,
          status: 'COMPLETED',
          dateFrom: `${params.dateFrom}T00:00:00.000`,
          dateTo: `${params.dateTo}T23:59:59.999`,
          page: index + 2,
          limit: PAGE_SIZE,
        }),
      ),
    );

    items = items.concat(...pages.flatMap((page) => page.items as PosOrderListItem[]));
  }

  return items.filter((order) => !EXCLUDED_REVENUE_STATUSES.has(String(order.status ?? '').toUpperCase()));
};

const extractRevenueTarget = (source: any) =>
  toNumber(
    source?.revenueTarget ??
      source?.targetRevenue ??
      source?.goalRevenue ??
      source?.summary?.revenueTarget ??
      source?.summary?.targetRevenue ??
      source?.summary?.goalRevenue ??
      source?.data?.revenueTarget ??
      source?.data?.summary?.revenueTarget ??
      0,
  );

/**
 * Dashboard service for fetching overview metrics and statuses.
 * Note: Real dashboard APIs will be implemented when reporting service is ready.
 */
export const dashboardService = {
  /**
   * Fetches dashboard overview data through the API Gateway.
   * Scoped by branch and warehouse if provided.
   */
  getDashboardOverview: async (params: DashboardOverviewParams): Promise<DashboardOverview> => {
    // Note: Do not wire aggressively if endpoint is not ready.
    // For now, this returns a structure that can be easily replaced by a real call.
    try {
      const response = await apiClient.get<DashboardOverview>('/dashboard/overview', { params });
      return unwrapResponse<DashboardOverview>(response.data);
    } catch (error) {
      // Return mock-like structure or propagate error depending on UX needs
      // At this phase, we'll let the component handle the error placeholder
      throw error;
    }
  },

  getRevenueOverview: async (params: DashboardRevenueOverviewParams): Promise<DashboardRevenueOverview> => {
    const [overviewResponse, posOrders, onlineOrders] = await Promise.all([
      apiClient.get('/dashboard/overview', {
        params: {
          branchId: params.branchId ?? undefined,
          dateFrom: params.dateFrom,
          dateTo: params.dateTo,
        },
      }),
      fetchAllPosOrders(params),
      fetchAllOnlineOrders(params),
    ]);

    const overviewPayload = unwrapResponse<any>(overviewResponse.data);
    const revenueTarget = extractRevenueTarget(overviewPayload);
    const dailyMap = new Map<string, DashboardDailyRevenueItem>(
      buildDateRange(params.dateFrom, params.dateTo).map((item) => [
        item.date,
        {
          date: item.date,
          label: item.label,
          posRevenue: 0,
          onlineRevenue: 0,
          otherRevenue: 0,
          totalRevenue: 0,
          orderCount: 0,
        },
      ]),
    );

    for (const order of posOrders) {
      const rawDate = getPosOrderDate(order);
      if (!rawDate) continue;
      const dateKey = formatDateOnly(new Date(rawDate));
      const bucket = dailyMap.get(dateKey);
      if (!bucket) continue;
      bucket.posRevenue += getPosOrderAmount(order);
      bucket.totalRevenue += getPosOrderAmount(order);
      bucket.orderCount += 1;
    }

    for (const order of onlineOrders) {
      if (!isOnlineRevenueOrder(order) || !order.createdAt) continue;
      const dateKey = formatDateOnly(new Date(order.createdAt));
      const bucket = dailyMap.get(dateKey);
      if (!bucket) continue;
      bucket.onlineRevenue += getOrderAmount(order);
      bucket.totalRevenue += getOrderAmount(order);
      bucket.orderCount += 1;
    }

    const dailyRevenue = Array.from(dailyMap.values());
    const summary = dailyRevenue.reduce<DashboardRevenueSummary>(
      (accumulator, item) => {
        accumulator.posRevenue += item.posRevenue;
        accumulator.onlineRevenue += item.onlineRevenue;
        accumulator.otherRevenue += item.otherRevenue;
        accumulator.totalRevenue += item.totalRevenue;
        return accumulator;
      },
      {
        totalRevenue: 0,
        posRevenue: 0,
        onlineRevenue: 0,
        otherRevenue: 0,
      },
    );

    return {
      summary,
      dailyRevenue,
      revenueTarget,
    };
  },
};
