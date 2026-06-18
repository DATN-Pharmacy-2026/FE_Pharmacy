import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams, Link } from 'react-router-dom';
import { Eye, SlidersHorizontal, ClipboardCheck, PackageCheck, Star, Truck } from 'lucide-react';
import { Select, Input, Button } from 'antd';
import { ShoppingOutlined, ClockCircleOutlined, SettingOutlined, CarOutlined, CheckCircleOutlined, CloseCircleOutlined, SearchOutlined, ReloadOutlined, InboxOutlined } from '@ant-design/icons';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppSelect,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  RowActions,
  type AppTableColumn,
} from '@components/common';
import AccountNav from '@components/public/AccountNav';
import { ROUTE_PATHS } from '@routes/route-paths';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { posApi } from '@services/operation/operation.api';
import type { PosOrderListItem } from '@services/operation/operation.types';
import { prescriptionService } from '@services/public/prescription.service';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import {
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  formatPrescriptionReviewStatus,
  getStatusBadgeClassName,
  normalizeEnumValue,
} from '@utils/statusLabels';
import { useTranslation } from 'react-i18next';

type UnifiedChannel = 'ONLINE' | 'POS';
type UnifiedSourceType = 'ONLINE_ORDER' | 'POS_ORDER';

type OrderPlacedState = {
  orderPlaced?: boolean;
  orderCode?: string;
  orderStatus?: string;
};

type UnifiedOrderItem = {
  id: string;
  code: string;
  channel: UnifiedChannel;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  staffName?: string;
  staffUsername?: string;
  orderStatus?: string;
  paymentStatus?: string;
  prescriptionStatus?: string;
  paymentMethod?: string;
  totalAmount: number;
  createdAt?: string;
  sourceType: UnifiedSourceType;
  detailPath?: string;
  rawData: Order | PosOrderListItem;
};

const PENDING_PRESCRIPTION_REVIEW_STATUSES = new Set([
  'WAITING_PRESCRIPTION_REVIEW',
  'WAITING_PHARMACIST_REVIEW',
  'PENDING_PRESCRIPTION_REVIEW',
  'PENDING_REVIEW',
  'UNDER_REVIEW',
]);

const STAFF_SEARCH_FIELDS = [
  'cashierName',
  'cashierUsername',
  'cashierEmail',
  'staffName',
  'staffUsername',
  'staffEmail',
  'createdByName',
  'createdByUsername',
  'createdByEmail',
  'assignedStaffName',
  'assignedStaffUsername',
  'assignedStaffEmail',
  'handledByName',
  'handledByUsername',
  'handledByEmail',
];

const DASH = '—';

const normalizeKeyword = (value: string) => value.trim().toLowerCase();

const normalizePaymentStatusForFilter = (value?: string | null) => {
  const normalized = normalizeEnumValue(value || '');
  if (!normalized) return '';
  if (normalized === 'SUCCESS' || normalized === 'COMPLETED') return 'PAID';
  if (normalized === 'CANCELLED') return 'CANCELED';
  return normalized;
};

const isUuidLike = (value?: string | null) => {
  const text = String(value ?? '').trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    text,
  );
};

const requiresPrescriptionApproval = (value?: string | null) => {
  const status = normalizeEnumValue(value || '');
  if (
    !status ||
    status === 'NO_PRESCRIPTION_REQUIRED' ||
    status === 'APPROVED' ||
    status === 'REJECTED'
  ) {
    return false;
  }
  return (
    PENDING_PRESCRIPTION_REVIEW_STATUSES.has(status) ||
    status.includes('PENDING')
  );
};

const getPosDisplayCode = (item: PosOrderListItem) =>
  item.receipt?.code ||
  item.receipt?.receiptCode ||
  item.receipt?.receiptNo ||
  item.receiptCode ||
  item.orderNo ||
  item.orderCode ||
  item.posCode ||
  (item.id ? `POS-${item.id.slice(0, 8).toUpperCase()}` : 'POS');

const getPosReceiptId = (item: PosOrderListItem) =>
  item.receiptId || item.receipt?.id;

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

const getPosPaymentMethodValue = (item: PosOrderListItem) =>
  item.paymentMethod ||
  item.payments?.[0]?.paymentMethod ||
  item.payments?.[0]?.method;

const getPosPaymentStatusValue = (item: PosOrderListItem) =>
  item.paymentStatus ||
  item.payments?.[0]?.paymentStatus ||
  item.payments?.[0]?.status;

const getUnifiedStaffValues = (item: UnifiedOrderItem) => {
  const raw = item.rawData as Record<string, unknown>;
  const values = [
    item.staffName,
    item.staffUsername,
    ...STAFF_SEARCH_FIELDS.map((field) => raw[field]),
  ];

  return values.filter(
    (value): value is string =>
      typeof value === 'string' &&
      value.trim().length > 0 &&
      !isUuidLike(value),
  );
};

const supportsStaffFiltering = (items: UnifiedOrderItem[]) =>
  items.some((item) => getUnifiedStaffValues(item).length > 0);

const matchesStaffKeyword = (item: UnifiedOrderItem, keyword: string) => {
  const normalized = normalizeKeyword(keyword);
  if (!normalized) return true;
  return getUnifiedStaffValues(item).some((value) =>
    value.toLowerCase().includes(normalized),
  );
};

const normalizeOnlineOrder = (
  item: Order,
  options?: { isPublicOrders?: boolean },
): UnifiedOrderItem => {
  const prescriptionStatus =
    item.prescriptionReviewStatus ||
    prescriptionService.getOrderReviewStatus(item.id) ||
    'NO_PRESCRIPTION_REQUIRED';

  return {
    id: item.id,
    code: item.code || item.id,
    channel: 'ONLINE',
    customerName: item.customerName || DASH,
    customerPhone: item.customerPhone || DASH,
    customerEmail: item.customerEmail,
    orderStatus: item.status,
    paymentStatus: item.paymentStatus,
    prescriptionStatus,
    paymentMethod: item.paymentMethod,
    totalAmount: Number(item.totalAmount || 0),
    createdAt: item.createdAt,
    sourceType: 'ONLINE_ORDER',
    detailPath: (options?.isPublicOrders
      ? ROUTE_PATHS.MY_ORDER_DETAIL
      : ROUTE_PATHS.ADMIN_ORDER_DETAIL
    ).replace(':id', item.id),
    rawData: item,
  };
};

const normalizePosOrder = (item: PosOrderListItem): UnifiedOrderItem => {
  const receiptId = getPosReceiptId(item);
  const staffName =
    item.cashierName && !isUuidLike(item.cashierName) ? item.cashierName : '';

  return {
    id: item.id || receiptId || getPosDisplayCode(item),
    code: getPosDisplayCode(item),
    channel: 'POS',
    customerName: item.customerName || 'Khách lẻ',
    customerPhone: item.customerPhone || DASH,
    staffName: staffName || undefined,
    orderStatus: item.status,
    paymentStatus: getPosPaymentStatusValue(item),
    prescriptionStatus: 'NO_PRESCRIPTION_REQUIRED',
    paymentMethod: getPosPaymentMethodValue(item),
    totalAmount: getPosAmountValue(item),
    createdAt: item.createdAt || item.receipt?.createdAt || item.receipt?.issuedAt,
    sourceType: 'POS_ORDER',
    detailPath: receiptId
      ? ROUTE_PATHS.POS_RECEIPT_DETAIL.replace(':id', receiptId)
      : undefined,
    rawData: item,
  };
};

const sortByCreatedAtDesc = (left: UnifiedOrderItem, right: UnifiedOrderItem) =>
  new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime();

const OrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'public', 'common']);
  const location = useLocation();
  const orderPlacedState = (location.state || {}) as OrderPlacedState;
  const [searchParams, setSearchParams] = useSearchParams();
  const isPublicOrders = location.pathname.startsWith('/my-orders');

  const allMyOrdersRef = useRef<UnifiedOrderItem[]>([]);
  const myOrdersLoadedRef = useRef<boolean>(false);

  const [items, setItems] = useState<UnifiedOrderItem[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceWarnings, setSourceWarnings] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [prescriptionFilter, setPrescriptionFilter] = useState('');
  const [staffKeyword, setStaffKeyword] = useState('');
  const [staffFilterMode, setStaffFilterMode] = useState<
    'unsupported' | 'client' | null
  >(null);
  const inFlightLoadKeyRef = useRef<string | null>(null);
  const [hasHydratedFilters, setHasHydratedFilters] = useState(false);
  const searchParamsString = searchParams.toString();
  const [counts, setCounts] = useState<Record<string, number>>({});

  // The fetchCounts logic is now integrated into the load function for public orders.

  useEffect(() => {
    const statusParam = searchParams.get('status');
    const paymentStatusParam = searchParams.get('paymentStatus');
    const channelParam = searchParams.get('channel');
    const staffKeywordParam = searchParams.get('staffKeyword');
    const prescriptionStatusParam =
      searchParams.get('prescriptionReviewStatus') ||
      searchParams.get('prescriptionStatus') ||
      (searchParams.get('requiresPrescriptionApproval') === 'true'
        ? 'PENDING'
        : '');
    const pageParam = Number(searchParams.get('page') || '1');

    setStatus(statusParam || '');
    setPaymentStatus(paymentStatusParam || '');
    setChannel(channelParam || '');
    setPrescriptionFilter(prescriptionStatusParam || '');
    setStaffKeyword(staffKeywordParam || '');
    setPage(Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1);
    setHasHydratedFilters(true);
  }, [searchParamsString]);

  const nextSearchParamsString = useMemo(() => {
    const next = new URLSearchParams();
    if (status) next.set('status', status);
    if (paymentStatus) next.set('paymentStatus', paymentStatus);
    if (channel) next.set('channel', channel);
    if (prescriptionFilter) next.set('prescriptionStatus', prescriptionFilter);
    if (staffKeyword.trim()) next.set('staffKeyword', staffKeyword.trim());
    if (page > 1) next.set('page', String(page));
    return next.toString();
  }, [
    channel,
    page,
    paymentStatus,
    prescriptionFilter,
    staffKeyword,
    status,
  ]);

  useEffect(() => {
    if (!hasHydratedFilters) {
      return;
    }
    if (nextSearchParamsString !== searchParamsString) {
      setSearchParams(new URLSearchParams(nextSearchParamsString), {
        replace: true,
      });
    }
  }, [
    hasHydratedFilters,
    nextSearchParamsString,
    searchParamsString,
    setSearchParams,
  ]);

  const fetchAllOnlineOrders = useCallback(async () => {
    const pageSize = 100;
    const params = {
      page: 1,
      limit: pageSize,
      status: status || undefined,
      paymentStatus: paymentStatus || undefined,
    };

    const first = await orderApi.list(params);
    const items = [...first.items];

    if (first.meta.totalPages > 1) {
      const pages = await Promise.all(
        Array.from({ length: first.meta.totalPages - 1 }, (_, index) =>
          orderApi.list({ ...params, page: index + 2 }),
        ),
      );
      for (const response of pages) {
        items.push(...response.items);
      }
    }

    return items;
  }, [paymentStatus, status]);

  const fetchAllPosOrders = useCallback(async () => {
    const pageSize = 100;
    const params = {
      page: 1,
      limit: pageSize,
      status: status || undefined,
    };

    const first = await posApi.list(params);
    const items = [...(first.items as PosOrderListItem[])];

    if (first.meta.totalPages > 1) {
      const pages = await Promise.all(
        Array.from({ length: first.meta.totalPages - 1 }, (_, index) =>
          posApi.list({ ...params, page: index + 2 }),
        ),
      );
      for (const response of pages) {
        items.push(...(response.items as PosOrderListItem[]));
      }
    }

    return items;
  }, [status]);

  const loadKey = useMemo(
    () =>
      JSON.stringify({
        mode: isPublicOrders ? 'public' : 'admin',
        page,
        limit,
        status,
        paymentStatus,
        channel,
        prescriptionFilter,
        staffKeyword: staffKeyword.trim(),
      }),
    [
      channel,
      isPublicOrders,
      limit,
      page,
      paymentStatus,
      prescriptionFilter,
      staffKeyword,
      status,
    ],
  );

  const load = useCallback(async (options?: { force?: boolean }) => {
    if (!options?.force && inFlightLoadKeyRef.current === loadKey) {
      return;
    }

    inFlightLoadKeyRef.current = loadKey;
    try {
      setIsLoading(true);
      setError(null);

      if (isPublicOrders) {
        let fullList = allMyOrdersRef.current;
        if (options?.force || !myOrdersLoadedRef.current) {
          const pageSize = 100;
          const first = await orderApi.listMy({ page: 1, limit: pageSize });
          const fetchedItems = [...first.items];
          if (first.meta.totalPages > 1) {
            const pages = await Promise.all(
              Array.from({ length: first.meta.totalPages - 1 }, (_, i) =>
                orderApi.listMy({ page: i + 2, limit: pageSize })
              )
            );
            for (const p of pages) fetchedItems.push(...p.items);
          }
          
          fullList = fetchedItems.map((item) =>
            normalizeOnlineOrder({
              ...item,
              prescriptionReviewStatus: item.prescriptionReviewStatus || prescriptionService.getOrderReviewStatus(item.id),
            }, { isPublicOrders: true })
          );
          allMyOrdersRef.current = fullList;
          myOrdersLoadedRef.current = true;
          
          const newCounts: Record<string, number> = { PENDING: 0, TO_PICKUP: 0, TO_RECEIVE: 0, COMPLETED: 0 };
          for (const order of fullList) {
             const st = order.orderStatus;
             const raw = order.rawData as Order;
             const note = raw.note || '';
             const fs = raw.fulfillmentStatus;
             
             if (st === 'PENDING') {
                 newCounts.PENDING++;
             } else if (['CONFIRMED', 'PROCESSING'].includes(st || '') && note.includes('fulfillment=PICKUP')) {
                 newCounts.TO_PICKUP++;
             } else if (
               ['READY_TO_SHIP', 'SHIPPING', 'IN_TRANSIT'].includes(fs || '') || 
               (!note.includes('fulfillment=PICKUP') && ['CONFIRMED', 'PROCESSING'].includes(st || ''))
             ) {
                 newCounts.TO_RECEIVE++;
             } else if (st === 'COMPLETED') {
                 newCounts.COMPLETED++;
             }
          }
          setCounts(newCounts);
        }

        let filtered = fullList;
        if (status === 'PENDING') {
           filtered = filtered.filter(o => o.orderStatus === 'PENDING');
        } else if (status === 'TO_PICKUP') {
           filtered = filtered.filter(o => {
              const st = o.orderStatus;
              const note = (o.rawData as Order).note || '';
              return ['CONFIRMED', 'PROCESSING'].includes(st || '') && note.includes('fulfillment=PICKUP');
           });
        } else if (status === 'TO_RECEIVE') {
           filtered = filtered.filter(o => {
              const st = o.orderStatus;
              const note = (o.rawData as Order).note || '';
              const fs = (o.rawData as Order).fulfillmentStatus;
              return ['READY_TO_SHIP', 'SHIPPING', 'IN_TRANSIT'].includes(fs || '') || 
                     (!note.includes('fulfillment=PICKUP') && ['CONFIRMED', 'PROCESSING'].includes(st || ''));
           });
        } else if (status === 'COMPLETED') {
           filtered = filtered.filter(o => o.orderStatus === 'COMPLETED');
        } else if (status) {
           filtered = filtered.filter(o => o.orderStatus === status);
        }
        
        if (paymentStatus) {
           filtered = filtered.filter(o => normalizePaymentStatusForFilter(o.paymentStatus) === normalizePaymentStatusForFilter(paymentStatus));
        }
        if (staffKeyword.trim()) {
           const lower = staffKeyword.trim().toLowerCase();
           filtered = filtered.filter(o => o.code.toLowerCase().includes(lower) || (o.rawData as Order).customerPhone?.toLowerCase().includes(lower));
        }

        filtered.sort(sortByCreatedAtDesc);

        const start = (page - 1) * limit;
        const paginated = filtered.slice(start, start + limit);
        
        setItems(paginated);
        setTotal(filtered.length);
        setTotalPages(Math.ceil(filtered.length / limit) || 1);
        setSourceWarnings([]);
        setStaffFilterMode(null);
        return;
      }

      const shouldLoadOnline = channel !== 'POS';
      const shouldLoadPos = channel !== 'ONLINE';

      const [onlineResult, posResult] = await Promise.allSettled([
        shouldLoadOnline ? fetchAllOnlineOrders() : Promise.resolve([] as Order[]),
        shouldLoadPos ? fetchAllPosOrders() : Promise.resolve([] as PosOrderListItem[]),
      ]);

      const warnings: string[] = [];
      const normalizedOnline =
        onlineResult.status === 'fulfilled'
          ? onlineResult.value.map((item) =>
            normalizeOnlineOrder({
              ...item,
              prescriptionReviewStatus:
                item.prescriptionReviewStatus ||
                prescriptionService.getOrderReviewStatus(item.id),
            }),
          )
          : [];
      const normalizedPos =
        posResult.status === 'fulfilled'
          ? posResult.value.map(normalizePosOrder)
          : [];

      if (shouldLoadOnline && onlineResult.status === 'rejected') {
        warnings.push('Không tải được đơn online.');
      }
      if (shouldLoadPos && posResult.status === 'rejected') {
        warnings.push('Không tải được đơn POS.');
      }

      if (
        (!shouldLoadOnline || onlineResult.status === 'rejected') &&
        (!shouldLoadPos || posResult.status === 'rejected')
      ) {
        throw new Error('ALL_SOURCES_FAILED');
      }

      const mergedItems = [...normalizedOnline, ...normalizedPos]
        .filter((item) => {
          if (channel && item.channel !== channel) return false;

          if (paymentStatus) {
            const normalizedPaymentStatus =
              normalizePaymentStatusForFilter(paymentStatus);
            if (
              normalizePaymentStatusForFilter(item.paymentStatus || '') !==
              normalizedPaymentStatus
            ) {
              return false;
            }
          }

          if (prescriptionFilter) {
            const normalizedPrescription = normalizeEnumValue(prescriptionFilter);
            if (normalizedPrescription === 'PENDING') {
              return requiresPrescriptionApproval(item.prescriptionStatus);
            }
            if (
              normalizeEnumValue(item.prescriptionStatus || '') !==
              normalizedPrescription
            ) {
              return false;
            }
          }

          if (staffKeyword.trim() && !matchesStaffKeyword(item, staffKeyword)) {
            return false;
          }

          return true;
        })
        .sort(sortByCreatedAtDesc);

      const hasStaffData = supportsStaffFiltering(mergedItems);
      const pagedItems = mergedItems.slice((page - 1) * limit, page * limit);

      setItems(pagedItems);
      setTotal(mergedItems.length);
      setTotalPages(Math.max(1, Math.ceil(mergedItems.length / limit)));
      setSourceWarnings(warnings);
      setStaffFilterMode(
        staffKeyword.trim()
          ? hasStaffData
            ? 'client'
            : 'unsupported'
          : null,
      );
    } catch {
      setError('Không tải được danh sách đơn hàng. Vui lòng thử lại.');
      setSourceWarnings([]);
      setItems([]);
      setTotal(0);
      setTotalPages(1);
      setStaffFilterMode(null);
    } finally {
      if (inFlightLoadKeyRef.current === loadKey) {
        inFlightLoadKeyRef.current = null;
      }
      setIsLoading(false);
    }
  }, [
    channel,
    fetchAllOnlineOrders,
    fetchAllPosOrders,
    isPublicOrders,
    limit,
    loadKey,
    page,
    paymentStatus,
    prescriptionFilter,
    staffKeyword,
    status,
  ]);

  useEffect(() => {
    void load();
  }, [loadKey, load]);

  const renderOrderStatusBadge = (statusValue?: string | null) => {
    const value = normalizeEnumValue(statusValue || 'PENDING');
    const className =
      value === 'COMPLETED'
        ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'
        : value === 'CONFIRMED'
          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
          : value === 'PROCESSING' || value === 'SHIPPING'
            ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25'
            : value === 'CANCELED' ||
              value === 'CANCELLED' ||
              value === 'FAILED'
              ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25';
    return <AppBadge className={className}>{formatOrderStatus(value)}</AppBadge>;
  };

  const renderPaymentStatusBadge = (
    statusValue?: string | null,
    methodValue?: string | null,
  ) => (
    <AppBadge className={getStatusBadgeClassName(statusValue)}>
      {formatPaymentStatus(statusValue, { method: methodValue })}
    </AppBadge>
  );

  const renderPaymentMethodChip = (value?: string | null) => (
    <span className='inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'>
      {formatPaymentMethod(value)}
    </span>
  );

  const renderPrescriptionStatusChip = (value?: string | null) => {
    const statusValue = normalizeEnumValue(value || 'NO_PRESCRIPTION_REQUIRED');
    const isRequiredFlow = statusValue !== 'NO_PRESCRIPTION_REQUIRED';
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${isRequiredFlow
          ? 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'
          }`}
      >
        {formatPrescriptionReviewStatus(statusValue)}
      </span>
    );
  };

  const cols = useMemo<AppTableColumn<UnifiedOrderItem>[]>(() => {
    if (isPublicOrders) {
      return [
        {
          header: t('admin:orders.fields.orderNo'),
          cell: (o) => o.code || '-',
        },
        {
          header: t('public:publicAccount.orderDetail.fields.orderStatus'),
          cell: (o) => renderOrderStatusBadge(o.orderStatus),
        },
        {
          header: t('public:publicAccount.orderDetail.fields.paymentStatus'),
          cell: (o) =>
            renderPaymentStatusBadge(o.paymentStatus, o.paymentMethod),
        },
        {
          header: t('admin:orders.fields.prescriptionReviewStatus'),
          cell: (o) => (
            <span data-testid='public-prescription-review-status'>
              {formatPrescriptionReviewStatus(o.prescriptionStatus)}
            </span>
          ),
        },
        {
          header: t('public:publicAccount.orderDetail.fields.amount'),
          cell: (o) => formatCurrencyVnd(o.totalAmount || 0),
        },
        {
          header: t('public:publicAccount.orderDetail.fields.created'),
          cell: (o) => formatDateTime(o.createdAt),
        },
        {
          id: 'actions',
          header: (
            <span className='sr-only'>
              {t('public:publicAccount.orderDetail.fields.actions')}
            </span>
          ),
          className: 'text-right',
          cell: (o) => (
            <RowActions>
              {o.detailPath ? (
                <Link to={o.detailPath}>
                  <AppIconButton
                    variant='view'
                    icon={<Eye size={16} />}
                    title={t('public:publicAccount.orderDetail.actions.view')}
                    aria-label={t('public:publicAccount.orderDetail.actions.view')}
                  />
                </Link>
              ) : null}
            </RowActions>
          ),
        },
      ];
    }

    return [
      {
        header: t('admin:orders.fields.orderNo'),
        headerClassName: 'min-w-[170px]',
        cellClassName: 'align-top',
        cell: (o) => (
          <div className='space-y-1'>
            <div className='whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100'>
              {o.code}
            </div>
            <div>
              <AppBadge
                className={
                  o.channel === 'POS'
                    ? 'bg-amber-500/10 text-amber-700 border-amber-500/25'
                    : 'bg-sky-500/10 text-sky-700 border-sky-500/25'
                }
              >
                {o.channel === 'POS' ? 'POS' : 'Online'}
              </AppBadge>
            </div>
            {o.staffName ? (
              <div className='text-xs text-muted-foreground'>
                {o.channel === 'POS' ? 'Thu ngân' : 'Xử lý'}: {o.staffName}
              </div>
            ) : null}
          </div>
        ),
      },
      {
        header: 'Khách hàng',
        headerClassName: 'min-w-[180px]',
        cellClassName: 'align-top',
        cell: (o) => (
          <div className='space-y-1'>
            <div className='font-medium text-slate-900 dark:text-slate-100'>
              {o.customerName || DASH}
            </div>
            <div className='text-xs text-muted-foreground'>
              {o.customerEmail || (o.channel === 'POS' ? 'Khách mua tại quầy' : 'Không có email')}
            </div>
          </div>
        ),
      },
      {
        header: 'Số điện thoại',
        headerClassName: 'min-w-[130px]',
        cellClassName: 'align-top',
        cell: (o) => (
          <span className='whitespace-nowrap font-mono text-sm text-slate-700 dark:text-slate-200'>
            {o.customerPhone || DASH}
          </span>
        ),
      },
      {
        header: t('public:publicAccount.orderDetail.fields.orderStatus'),
        headerClassName: 'min-w-[140px] text-center',
        cellClassName: 'text-center align-top',
        cell: (o) => renderOrderStatusBadge(o.orderStatus),
      },
      {
        header: t('public:publicAccount.orderDetail.fields.paymentStatus'),
        headerClassName: 'min-w-[150px] text-center',
        cellClassName: 'text-center align-top',
        cell: (o) => renderPaymentStatusBadge(o.paymentStatus, o.paymentMethod),
      },
      {
        header: t('admin:orders.fields.prescriptionReviewStatus'),
        headerClassName: 'min-w-[170px] text-center',
        cellClassName: 'text-center align-top',
        cell: (o) => renderPrescriptionStatusChip(o.prescriptionStatus),
      },
      {
        header: 'Phương thức thanh toán',
        headerClassName: 'min-w-[150px] text-center',
        cellClassName: 'text-center align-top',
        cell: (o) => renderPaymentMethodChip(o.paymentMethod),
      },
      {
        header: t('public:publicAccount.orderDetail.fields.amount'),
        headerClassName: 'min-w-[140px] text-right',
        cellClassName: 'text-right align-top',
        cell: (o) => (
          <span className='whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100'>
            {formatCurrencyVnd(o.totalAmount || 0)}
          </span>
        ),
      },
      {
        header: t('public:publicAccount.orderDetail.fields.created'),
        headerClassName: 'min-w-[155px]',
        cellClassName: 'align-top',
        cell: (o) => {
          const formatted = formatDateTime(o.createdAt);
          const [time = '-', date = ''] = formatted.split(' ');
          return (
            <div className='space-y-1 whitespace-nowrap'>
              <div className='font-medium text-slate-900 dark:text-slate-100'>
                {time}
              </div>
              <div className='text-xs text-muted-foreground'>{date}</div>
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: (
          <span className='sr-only'>
            {t('public:publicAccount.orderDetail.fields.actions')}
          </span>
        ),
        headerClassName: 'w-20 text-right',
        cellClassName: 'w-20 text-right align-top',
        cell: (o) => (
          <RowActions>
            {o.detailPath ? (
              <Link to={o.detailPath}>
                <AppIconButton
                  variant='view'
                  icon={<Eye size={16} />}
                  title={t('public:publicAccount.orderDetail.actions.view')}
                  aria-label={t('public:publicAccount.orderDetail.actions.view')}
                />
              </Link>
            ) : (
              <span className='text-xs text-muted-foreground'>{DASH}</span>
            )}
          </RowActions>
        ),
      },
    ];
  }, [isPublicOrders, t]);

  const hasActiveFilter = Boolean(
    status ||
    paymentStatus ||
    channel ||
    prescriptionFilter ||
    staffKeyword.trim(),
  );

  if (isLoading) {
    return <LoadingState variant='table' message='Đang tải danh sách đơn hàng...' />;
  }

  if (error) {
    return (
      <ErrorState
        title={
          isPublicOrders ? t('publicAccount.ordersPage.title') : t('admin:orders.title')
        }
        message={error}
        retry={load}
      />
    );
  }

  const content = (
    <div className='space-y-4'>
      <AppPageHeader
        title={isPublicOrders ? t('publicAccount.ordersPage.title') : t('admin:orders.title')}
        description={
          isPublicOrders
            ? t('publicAccount.ordersPage.description')
            : 'Trang tổng hợp đơn online và đơn POS trong hệ thống.'
        }
      />

      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>
              {t('public:publicAccount.ordersPage.filterTitle')}
            </span>
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7'>
            <AppSelect
              placeholder={t('public:publicAccount.orderDetail.fields.orderStatus')}
              value={status || 'ALL'}
              onValueChange={(value) => {
                setStatus(value === 'ALL' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái đơn' },
                { value: 'PENDING', label: formatOrderStatus('PENDING') },
                { value: 'CONFIRMED', label: formatOrderStatus('CONFIRMED') },
                { value: 'PROCESSING', label: formatOrderStatus('PROCESSING') },
                { value: 'SHIPPING', label: formatOrderStatus('SHIPPING') },
                { value: 'COMPLETED', label: formatOrderStatus('COMPLETED') },
                { value: 'CANCELED', label: formatOrderStatus('CANCELED') },
                { value: 'FAILED', label: formatOrderStatus('FAILED') },
              ]}
            />

            <AppSelect
              placeholder={t('public:publicAccount.orderDetail.fields.paymentStatus')}
              value={paymentStatus || 'ALL'}
              onValueChange={(value) => {
                setPaymentStatus(value === 'ALL' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái thanh toán' },
                { value: 'PENDING', label: formatPaymentStatus('PENDING') },
                { value: 'PAYMENT_PENDING', label: formatPaymentStatus('PAYMENT_PENDING') },
                { value: 'PROCESSING', label: formatPaymentStatus('PROCESSING') },
                { value: 'PAID', label: formatPaymentStatus('PAID') },
                { value: 'FAILED', label: formatPaymentStatus('FAILED') },
                { value: 'CANCELED', label: formatPaymentStatus('CANCELED') },
                { value: 'REFUNDED', label: formatPaymentStatus('REFUNDED') },
                { value: 'REFUND_PENDING', label: formatPaymentStatus('REFUND_PENDING') },
              ]}
            />

            {!isPublicOrders ? (
              <AppInput
                placeholder='Nhập tênnhân viên'
                value={staffKeyword}
                onChange={(event) => {
                  setStaffKeyword(event.target.value);
                  setPage(1);
                }}
              />
            ) : null}

            {!isPublicOrders ? (
              <AppSelect
                placeholder='Kênh đơn hàng'
                value={channel || 'ALL'}
                onValueChange={(value) => {
                  setChannel(value === 'ALL' ? '' : value);
                  setPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả kênh' },
                  { value: 'ONLINE', label: 'Online' },
                  { value: 'POS', label: 'POS' },
                ]}
              />
            ) : null}

            {!isPublicOrders ? (
              <AppSelect
                placeholder='Duyệt đơn thuốc'
                value={prescriptionFilter || 'ALL'}
                onValueChange={(value) => {
                  setPrescriptionFilter(value === 'ALL' ? '' : value);
                  setPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả trạng thái duyệt' },
                  { value: 'PENDING', label: 'Chờ duyệt đơn thuốc' },
                  { value: 'APPROVED', label: 'Đã duyệt' },
                  { value: 'REJECTED', label: 'Từ chối' },
                  { value: 'NO_PRESCRIPTION_REQUIRED', label: 'Không yêu cầu đơn thuốc' },
                ]}
              />
            ) : null}
          </div>

          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton
              variant='ghost'
              size='sm'
              onClick={() => {
                setStatus('');
                setPaymentStatus('');
                setChannel('');
                setPrescriptionFilter('');
                setStaffKeyword('');
                setPage(1);
                setSearchParams({}, { replace: true });
              }}
            >
              {t('public:publicAccount.ordersPage.resetFilters')}
            </AppButton>
          </div>

          {!isPublicOrders && staffFilterMode === 'client' ? (
            <div className='mt-3 text-xs text-amber-700 dark:text-amber-300'>
              Lọc nhân viên đang được áp dụng ở FE vì backend chưa hỗ trợ `staffKeyword`.
            </div>
          ) : null}

          {!isPublicOrders && staffFilterMode === 'unsupported' ? (
            <div className='mt-3 text-xs text-amber-700 dark:text-amber-300'>
              Backend hiện chưa trả đủ field nhân viên cho mọi nguồn đơn, nên chưa thể lọc chính xác hoàn toàn theo nhân viên / tài khoản.
            </div>
          ) : null}

          {sourceWarnings.map((warning) => (
            <div
              key={warning}
              className='mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
            >
              {warning}
            </div>
          ))}
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState
          title={hasActiveFilter ? 'Không tìm thấy đơn hàng phù hợp với bộ lọc.' : 'Chưa có đơn hàng.'}
          description={
            hasActiveFilter
              ? 'Hãy điều chỉnh bộ lọc để tìm thêm đơn hàng.'
              : 'Dữ liệu đơn hàng sẽ hiển thị tại đây khi hệ thống phát sinh giao dịch.'
          }
          className='m-4'
        />
      ) : (
        <div className='space-y-4'>
          <div className='overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm dark:bg-card/95'>
            <div data-testid={isPublicOrders ? 'public-order-list' : undefined}>
              <AppTable<UnifiedOrderItem>
                tableTestId='order-table'
                columns={cols}
                data={items}
                rowKey={(o) => `${o.sourceType}-${o.id}`}
                rowTestId={isPublicOrders ? (() => 'public-order-item') : undefined}
                className={!isPublicOrders ? 'admin-orders-table [&_[data-slot=table]]:min-w-[1320px]' : undefined}
              />
            </div>
          </div>

          {total > 0 && (
            <AppPagination
              page={page}
              limit={limit}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );

  if (isPublicOrders) {
    return (
      <div data-testid='public-my-orders-page' className='public-account-layout'>
        <AccountNav />
        <div style={{ flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 32, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: 0 }}>Đơn mua</h1>
            <span style={{ color: '#1677ff', fontSize: 14, cursor: 'pointer' }} onClick={() => { setStatus(''); setPaymentStatus(''); setStaffKeyword(''); setPage(1); }}>Xem lịch sử mua hàng</span>
          </div>

          {orderPlacedState.orderPlaced ? (
            <div className="border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg p-4 mb-6">
              <div data-testid="account-order-success-message" className="font-semibold">
                Đặt hàng thành công
              </div>
              <p className="mt-1 text-sm">
                Mã đơn: {orderPlacedState.orderCode || '-'} · Trạng thái: {orderPlacedState.orderStatus || 'PENDING'}
              </p>
            </div>
          ) : null}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
            <div
              style={{ border: status === 'PENDING' ? '1px solid #1677ff' : '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', gap: 8, transition: 'all 0.2s', backgroundColor: status === 'PENDING' ? '#f0f5ff' : '#fff' }}
              onClick={() => { setStatus(status === 'PENDING' ? '' : 'PENDING'); setPage(1); }}
            >
              <ClipboardCheck size={24} color={status === 'PENDING' ? '#1677ff' : '#1e293b'} strokeWidth={1.5} />
              <div style={{ fontSize: 13, color: status === 'PENDING' ? '#1677ff' : '#334155', fontWeight: 'bold' }}>Chờ xác nhận {counts['PENDING'] ? `(${counts['PENDING']})` : '0'}</div>
            </div>

            <div
              style={{ border: status === 'TO_PICKUP' ? '1px solid #1677ff' : '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', gap: 8, transition: 'all 0.2s', backgroundColor: status === 'TO_PICKUP' ? '#f0f5ff' : '#fff' }}
              onClick={() => { setStatus(status === 'TO_PICKUP' ? '' : 'TO_PICKUP'); setPage(1); }}
            >
              <PackageCheck size={24} color={status === 'TO_PICKUP' ? '#1677ff' : '#1e293b'} strokeWidth={1.5} />
              <div style={{ fontSize: 13, color: status === 'TO_PICKUP' ? '#1677ff' : '#334155', fontWeight: 'bold' }}>Chờ lấy hàng {counts['TO_PICKUP'] ? `(${counts['TO_PICKUP']})` : '0'}</div>
            </div>

            <div
              style={{ border: status === 'TO_RECEIVE' ? '1px solid #1677ff' : '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', gap: 8, transition: 'all 0.2s', backgroundColor: status === 'TO_RECEIVE' ? '#f0f5ff' : '#fff' }}
              onClick={() => { setStatus(status === 'TO_RECEIVE' ? '' : 'TO_RECEIVE'); setPage(1); }}
            >
              <Truck size={24} color={status === 'TO_RECEIVE' ? '#1677ff' : '#1e293b'} strokeWidth={1.5} />
              <div style={{ fontSize: 13, color: status === 'TO_RECEIVE' ? '#1677ff' : '#334155', fontWeight: 'bold' }}>Chờ giao hàng {counts['TO_RECEIVE'] ? `(${counts['TO_RECEIVE']})` : '0'}</div>
            </div>

            <div
              style={{ border: status === 'COMPLETED' ? '1px solid #1677ff' : '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', gap: 8, transition: 'all 0.2s', backgroundColor: status === 'COMPLETED' ? '#f0f5ff' : '#fff' }}
              onClick={() => { setStatus(status === 'COMPLETED' ? '' : 'COMPLETED'); setPage(1); }}
            >
              <Star size={24} color={status === 'COMPLETED' ? '#1677ff' : '#1e293b'} strokeWidth={1.5} />
              <div style={{ fontSize: 13, color: status === 'COMPLETED' ? '#1677ff' : '#334155', fontWeight: 'bold' }}>Đánh giá {counts['COMPLETED'] ? `(${counts['COMPLETED']})` : '0'}</div>
            </div>
          </div>

          <div style={{ border: '1px solid #f0f0f0', borderRadius: 12, padding: 24, marginBottom: 24, display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, marginBottom: 8, color: '#000', fontWeight: 'bold' }}>Trạng thái đơn</div>
              <Select size="large" value={status || 'all'} onChange={(val) => { setStatus(val === 'all' ? '' : val); setPage(1); }} style={{ width: '100%' }}>
                <Select.Option value="all">Tất cả trạng thái</Select.Option>
                <Select.Option value="PENDING">Chờ xác nhận</Select.Option>
                <Select.Option value="TO_PICKUP">Chờ lấy hàng</Select.Option>
                <Select.Option value="TO_RECEIVE">Chờ giao hàng</Select.Option>
                <Select.Option value="SHIPPING">Đang vận chuyển</Select.Option>
                <Select.Option value="COMPLETED">Hoàn thành / Đánh giá</Select.Option>
                <Select.Option value="CANCELED">Đã hủy</Select.Option>
                <Select.Option value="FAILED">Giao thất bại</Select.Option>
              </Select>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, marginBottom: 8, color: '#000', fontWeight: 'bold' }}>Thanh toán</div>
              <Select size="large" value={paymentStatus || 'all'} onChange={(val) => { setPaymentStatus(val === 'all' ? '' : val); setPage(1); }} style={{ width: '100%' }}>
                <Select.Option value="all">Tất cả phương thức</Select.Option>
                <Select.Option value="PENDING">Chưa thanh toán</Select.Option>
                <Select.Option value="PAID">Đã thanh toán</Select.Option>
                <Select.Option value="FAILED">Thanh toán lỗi</Select.Option>
                <Select.Option value="REFUNDED">Đã hoàn tiền</Select.Option>
              </Select>
            </div>
            <div style={{ flex: 2 }}>
              <div style={{ fontSize: 13, marginBottom: 8, color: '#000', fontWeight: 'bold' }}>Mã đơn hàng</div>
              <Input size="large" placeholder="Nhập mã đơn hàng" value={staffKeyword} onChange={(e) => { setStaffKeyword(e.target.value); setPage(1); }} prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} />
            </div>
            <Button size="large" icon={<ReloadOutlined style={{ color: '#1677ff' }} />} style={{ color: '#1677ff', borderColor: '#91caff' }} onClick={() => { setStatus(''); setPaymentStatus(''); setStaffKeyword(''); setPage(1); load({ force: true }); }}>Lọc lại / Làm mới</Button>
          </div>

          {items.length === 0 ? (
            <div style={{ border: '1px solid #f0f0f0', borderRadius: 12, padding: '64px 24px', textAlign: 'center', backgroundColor: '#fafafa' }}>
              <div style={{ width: 160, height: 160, margin: '0 auto 24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <InboxOutlined style={{ fontSize: 80, color: '#a6c1ee' }} />
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Chưa có đơn hàng</h2>
              <p style={{ color: '#595959', marginBottom: 24 }}>Bạn chưa có đơn hàng nào.<br />Hãy khám phá các sản phẩm và đặt đơn đầu tiên của bạn.</p>
              <Link to={ROUTE_PATHS.PRODUCTS}>
                <Button type="primary" size="large" icon={<ShoppingOutlined />} style={{ borderRadius: 8, fontWeight: 600, height: 48, padding: '0 32px' }}>
                  Mua sắm ngay
                </Button>
              </Link>
              <div style={{ marginTop: 24 }}>
                <Button type="link" style={{ fontWeight: 600, fontSize: 15 }}>
                  Xem sản phẩm bán chạy &gt;
                </Button>
              </div>
            </div>
          ) : (
            <div className='overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm dark:bg-card/95'>
              <div data-testid='public-order-list'>
                <AppTable<UnifiedOrderItem>
                  tableTestId='order-table'
                  columns={cols}
                  data={items}
                  rowKey={(o) => `${o.sourceType}-${o.id}`}
                  rowTestId={() => 'public-order-item'}
                />
              </div>
              {total > 0 && (
                <div style={{ padding: 16 }}>
                  <AppPagination
                    page={page}
                    limit={limit}
                    total={total}
                    totalPages={totalPages}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-testid='admin-orders-page' className='space-y-4'>
      {content}
    </div>
  );
};

export default OrdersPage;
