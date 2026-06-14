import React, { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { catalogService } from '@services/catalog/catalog.service';
import { inventoryApi } from '@services/operation/operation.api';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppPagination,
  AppSelect,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import type { InventoryRow } from '@services/operation/operation.types';
import { useTranslation } from 'react-i18next';
import { toVietnameseApiError } from '@utils/api-error';

const SORT_BY_DEFAULT = '__DEFAULT__';
const SORT_OPTIONS = [
  { label: 'Mặc định (mới nhất)', value: SORT_BY_DEFAULT },
  { label: 'Hạn dùng', value: 'expiryDate' },
  { label: 'Số lượng khả dụng', value: 'quantityAvailable' },
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ProductLookupValue = {
  name?: string;
  sku?: string;
  barcode?: string;
};

const getExpiryMeta = (
  expiryDate?: string,
): { label: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } => {
  if (!expiryDate) return { label: 'Không rõ', tone: 'neutral' };
  const date = new Date(expiryDate);
  if (isNaN(date.getTime())) return { label: 'Không rõ', tone: 'neutral' };
  const diffDays = Math.floor((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: 'Hết hạn', tone: 'danger' };
  if (diffDays <= 15) return { label: 'Gần hết hạn', tone: 'danger' };
  if (diffDays <= 45) return { label: 'Sắp hết hạn', tone: 'warning' };
  return { label: 'Còn hạn', tone: 'success' };
};

const shortenId = (value?: string) => {
  const normalized = value?.trim();
  if (!normalized) return '';
  return normalized.length > 8 ? `${normalized.slice(0, 8)}...` : normalized;
};

const getProductDisplay = (
  row: InventoryRow,
  productLookup?: ProductLookupValue,
): { primary: string; secondary?: string } => {
  const productName =
    row.productName?.trim() ||
    row.product?.name?.trim() ||
    productLookup?.name?.trim();
  const sku = row.sku?.trim() || row.product?.sku?.trim() || productLookup?.sku?.trim();
  const barcode =
    row.barcode?.trim() ||
    row.product?.barcode?.trim() ||
    productLookup?.barcode?.trim();

  if (productName) {
    return {
      primary: productName,
      secondary: sku ? `SKU: ${sku}` : barcode ? `Mã vạch: ${barcode}` : 'Chưa có SKU',
    };
  }

  if (sku) {
    return {
      primary: sku,
      secondary: barcode ? `Mã vạch: ${barcode}` : undefined,
    };
  }

  if (barcode) {
    return {
      primary: barcode,
      secondary: row.productId ? `ID: ${shortenId(row.productId)}` : undefined,
    };
  }

  return {
    primary: row.productId ? shortenId(row.productId) : '-',
    secondary: 'Chưa có SKU',
  };
};

const getBatchDisplay = (row: InventoryRow): { primary: string; secondary?: string } => {
  const batchCode =
    row.batchCode?.trim() ||
    row.lotCode?.trim() ||
    row.lotNumber?.trim() ||
    row.batchNo?.trim() ||
    row.batch?.batchNo?.trim();

  if (batchCode) {
    return {
      primary: batchCode,
      secondary: row.batchId ? `ID: ${shortenId(row.batchId)}` : undefined,
    };
  }

  return {
    primary: row.batchId ? shortenId(row.batchId) : '-',
  };
};

const ExpiryBadge: React.FC<{ expiryDate?: string }> = ({ expiryDate }) => {
  const { label, tone } = getExpiryMeta(expiryDate);
  const cls =
    tone === 'danger'
      ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'
      : tone === 'warning'
        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
        : tone === 'success'
          ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'
          : 'bg-muted text-muted-foreground border-border';
  return <AppBadge className={cls}>{label}</AppBadge>;
};

const InventoryPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState<InventoryRow[]>([]);
  const [productLookup, setProductLookup] = useState<Record<string, ProductLookupValue>>({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [productQuery, setProductQuery] = useState('');
  const [batchQuery, setBatchQuery] = useState('');
  const [sortBy, setSortBy] = useState(SORT_BY_DEFAULT);
  const [hasAvailable, setHasAvailable] = useState(false);
  const [stockStatus, setStockStatus] = useState('ALL');

  const [appliedProductQuery, setAppliedProductQuery] = useState('');
  const [appliedBatchQuery, setAppliedBatchQuery] = useState('');
  const [appliedSortBy, setAppliedSortBy] = useState('');
  const [appliedHasAvailable, setAppliedHasAvailable] = useState(false);
  const [appliedStockStatus, setAppliedStockStatus] = useState('ALL');

  useEffect(() => {
    const nextProductQuery = searchParams.get('productId') || searchParams.get('q') || '';
    const nextBatchQuery = searchParams.get('batchCode') || '';
    const nextSortBy = searchParams.get('sortBy') || '';
    const nextHasAvailable = searchParams.get('hasAvailableQuantity') === 'true';
    const nextStockStatus = searchParams.get('stockStatus') || 'ALL';

    setProductQuery(nextProductQuery);
    setBatchQuery(nextBatchQuery);
    setSortBy(nextSortBy || SORT_BY_DEFAULT);
    setHasAvailable(nextHasAvailable);
    setStockStatus(nextStockStatus);

    setAppliedProductQuery(nextProductQuery);
    setAppliedBatchQuery(nextBatchQuery);
    setAppliedSortBy(nextSortBy);
    setAppliedHasAvailable(nextHasAvailable);
    setAppliedStockStatus(nextStockStatus);
    setPage(1);
  }, [searchParams]);

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, limit: 20 };
      const normalizedProductQuery = appliedProductQuery.trim();
      const normalizedBatchQuery = appliedBatchQuery.trim();

      if (normalizedProductQuery) {
        if (UUID_PATTERN.test(normalizedProductQuery)) {
          params.productId = normalizedProductQuery;
        } else {
          const products = await catalogService.getProducts({
            search: normalizedProductQuery,
            page: 1,
            limit: 100,
          });
          const productIds = Array.from(
            new Set(
              products.items
                .map((product) => product.id)
                .filter((value): value is string => Boolean(value)),
            ),
          );

          if (productIds.length === 0) {
            setItems([]);
            setTotal(0);
            setTotalPages(1);
            setError(null);
            return;
          }

          params.productIds = productIds.join(',');
        }
      }

      if (normalizedBatchQuery) params.batchCode = normalizedBatchQuery;
      if (appliedSortBy) params.sortBy = appliedSortBy;
      if (appliedHasAvailable) params.hasAvailableQuantity = true;
      if (appliedStockStatus && appliedStockStatus !== 'ALL') params.stockStatus = appliedStockStatus;

      if (import.meta.env.DEV) {
        console.log('[InventoryPage] GET /inventory params:', params);
      }

      const res = await inventoryApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error(
          '[InventoryPage] Backend 500 response:',
          JSON.stringify(
            {
              status: e?.response?.status,
              message: e?.response?.data?.message,
              error: e?.response?.data?.error,
              data: e?.response?.data,
            },
            null,
            2,
          ),
        );
      }
      setError(toVietnameseApiError(e, t('admin:inventory.loadFailed')));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedBatchQuery, appliedHasAvailable, appliedProductQuery, appliedSortBy, appliedStockStatus, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const missingProductIds = Array.from(
      new Set(
        items
          .filter((item) => item.productId && !item.productName && !item.product?.name)
          .map((item) => item.productId as string)
          .filter((productId) => !productLookup[productId]),
      ),
    );

    if (missingProductIds.length === 0) return;

    let cancelled = false;

    void Promise.all(
      missingProductIds.map(async (productId) => {
        try {
          const product = await catalogService.getProduct(productId);
          return [
            productId,
            {
              name: product.name,
              sku: product.sku,
              barcode: product.barcode ?? undefined,
            },
          ] as const;
        } catch {
          return [productId, {}] as const;
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      setProductLookup((prev) => ({
        ...prev,
        ...Object.fromEntries(entries),
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [items, productLookup]);

  const handleApply = () => {
    setAppliedProductQuery(productQuery);
    setAppliedBatchQuery(batchQuery);
    setAppliedSortBy(sortBy === SORT_BY_DEFAULT ? '' : sortBy);
    setAppliedHasAvailable(hasAvailable);
    setAppliedStockStatus(stockStatus);
    setPage(1);
  };

  const handleReset = () => {
    setProductQuery('');
    setBatchQuery('');
    setSortBy(SORT_BY_DEFAULT);
    setHasAvailable(false);
    setStockStatus('ALL');
    setAppliedProductQuery('');
    setAppliedBatchQuery('');
    setAppliedSortBy('');
    setAppliedHasAvailable(false);
    setAppliedStockStatus('ALL');
    setPage(1);
  };

  const cols: AppTableColumn<InventoryRow>[] = [
    {
      header: 'Sản phẩm',
      headerClassName: 'w-[34%]',
      cellClassName: 'w-[34%] align-top whitespace-normal break-words',
      cell: (row) => {
        const display = getProductDisplay(
          row,
          row.productId ? productLookup[row.productId] : undefined,
        );
        return (
          <div className='min-w-0'>
            <div className='whitespace-normal break-words font-medium text-foreground'>{display.primary}</div>
            {display.secondary ? (
              <div className='whitespace-normal break-words text-xs text-muted-foreground'>{display.secondary}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      header: 'Lô/Batch',
      headerClassName: 'w-[18%]',
      cellClassName: 'w-[18%] align-top whitespace-normal break-words',
      cell: (row) => {
        const display = getBatchDisplay(row);
        return (
          <div className='min-w-0'>
            <div className='whitespace-normal break-words font-medium text-foreground'>{display.primary}</div>
            {display.secondary ? (
              <div className='whitespace-normal break-all text-xs text-muted-foreground'>{display.secondary}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      header: 'Hạn dùng',
      headerClassName: 'w-[12%] text-center',
      cellClassName: 'text-center',
      cell: (row) =>
        row.expiryDate ? new Date(row.expiryDate).toLocaleDateString('vi-VN') : '-',
    },
    {
      header: 'Trạng thái hạn',
      headerClassName: 'w-[13%] text-center',
      cellClassName: 'text-center',
      cell: (row) => <ExpiryBadge expiryDate={row.expiryDate} />,
    },
    {
      header: 'Tồn kho',
      headerClassName: 'w-[8%] text-right',
      cellClassName: 'text-right tabular-nums',
      cell: (row) => row.quantity,
    },
    {
      header: 'Đặt giữ',
      headerClassName: 'w-[7%] text-right',
      cellClassName: 'text-right tabular-nums',
      cell: (row) => row.reservedQuantity ?? 0,
    },
    {
      header: 'Khả dụng',
      headerClassName: 'w-[8%] text-right',
      cellClassName: 'text-right tabular-nums',
      cell: (row) => row.availableQuantity ?? row.quantity,
    },
  ];

  return (
    <div data-testid='admin-inventory-page' className='space-y-5'>

      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>Bộ lọc</span>
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <AppInput
              data-testid='inventory-product-filter'
              label='Tên sản phẩm / SKU / mã vạch'
              placeholder='Nhập tên thuốc, SKU hoặc mã vạch...'
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
            />
            <AppInput
              data-testid='inventory-batch-filter'
              label='Số lô'
              placeholder='Nhập số lô...'
              value={batchQuery}
              onChange={(e) => setBatchQuery(e.target.value)}
            />
            <AppSelect
              label='Sắp xếp theo'
              options={SORT_OPTIONS}
              value={sortBy || SORT_BY_DEFAULT}
              onValueChange={setSortBy}
            />
            <AppSelect
              label='Trạng thái tồn kho'
              options={[
                { label: 'Tất cả trạng thái', value: 'ALL' },
                { label: 'Còn hàng', value: 'IN_STOCK' },
                { label: 'Sắp hết', value: 'LOW_STOCK' },
                { label: 'Hết hàng', value: 'OUT_OF_STOCK' },
              ]}
              value={stockStatus}
              onValueChange={setStockStatus}
            />
            <div className='flex items-end pb-1'>
              <label className='inline-flex cursor-pointer items-center gap-2 text-sm text-foreground'>
                <input
                  data-testid='inventory-available-filter'
                  type='checkbox'
                  className='h-4 w-4 rounded border-border'
                  checked={hasAvailable}
                  onChange={(e) => setHasAvailable(e.target.checked)}
                />
                Chỉ hàng còn tồn
              </label>
            </div>
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton variant='ghost' size='sm' onClick={handleReset}>
              <X size={14} className='mr-1' />
              Đặt lại
            </AppButton>
            <AppButton size='sm' onClick={handleApply} disabled={isLoading}>
              Áp dụng
            </AppButton>
          </div>
        </div>
      </AppCard>

      {isLoading && items.length === 0 ? (
        <AppCard noPadding>
          <LoadingState variant='table' className='p-6' />
        </AppCard>
      ) : error && items.length === 0 ? (
        <ErrorState title={t('admin:inventory.title')} message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title={t('admin:inventory.empty')} />
      ) : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'>
            <AppTable<InventoryRow>
              tableTestId='inventory-table'
              columns={cols}
              data={items}
              rowKey={(row) => row.id}
              rowTestId={() => 'inventory-row'}
              tableClassName='table-fixed'
            />
          </div>
          <AppPagination
            page={page}
            limit={20}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
