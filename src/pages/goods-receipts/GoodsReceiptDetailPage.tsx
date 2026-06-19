import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AppCard,
  AppPageHeader,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  type AppTableColumn,
} from '@components/common';
import { branchApi, goodsReceiptApi, warehouseApi } from '@services/operation/operation.api';
import type { GoodsReceipt, GoodsReceiptItem } from '@services/operation/operation.types';
import { catalogService } from '@services/catalog/catalog.service';
import { formatCurrencyVnd } from '@utils/formatters';
import { toVietnameseApiError } from '@utils/api-error';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bản nháp',
  RECEIVED: 'Đã nhập kho',
  CANCELLED: 'Đã hủy',
};

const GoodsReceiptDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const [data, setData] = useState<GoodsReceipt | null>(null);
  const [productNameMap, setProductNameMap] = useState<Record<string, string>>({});
  const [branchNameMap, setBranchNameMap] = useState<Record<string, string>>({});
  const [warehouseNameMap, setWarehouseNameMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const receipt = await goodsReceiptApi.detail(id);
      setData(receipt);

      const productIds = Array.from(
        new Set((receipt.items || []).map((item) => item.productId).filter(Boolean)),
      );

      const [branchRes, warehouseRes, productEntries] = await Promise.all([
        branchApi.list({ page: 1, limit: 100 }),
        warehouseApi.list({ page: 1, limit: 100 }),
        Promise.all(
          productIds.map(async (productId) => {
            try {
              const product = await catalogService.getProduct(productId);
              return [productId, product.sku ? `${product.sku} - ${product.name}` : product.name] as const;
            } catch {
              return [productId, productId] as const;
            }
          }),
        ),
      ]);

      setBranchNameMap(
        Object.fromEntries(
          (branchRes.items || []).map((branch) => [
            branch.id,
            branch.name || branch.code || branch.id,
          ]),
        ),
      );
      setWarehouseNameMap(
        Object.fromEntries(
          (warehouseRes.items || []).map((warehouse) => [
            warehouse.id,
            warehouse.name || warehouse.code || warehouse.id,
          ]),
        ),
      );
      setProductNameMap(Object.fromEntries(productEntries));
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, 'Không tải được chi tiết phiếu nhập kho.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const columns: AppTableColumn<GoodsReceiptItem>[] = useMemo(
    () => [
      {
        header: 'Sản phẩm',
        cell: (row) => productNameMap[row.productId] || row.productId,
      },
      { header: 'Mã lô', cell: (row) => row.batchNo || row.batchId || '-' },
      {
        header: 'Ngày sản xuất',
        cell: (row) =>
          row.manufactureDate
            ? new Date(row.manufactureDate).toLocaleDateString('vi-VN')
            : '-',
      },
      {
        header: 'Hạn sử dụng',
        cell: (row) =>
          row.expiryDate
            ? new Date(row.expiryDate).toLocaleDateString('vi-VN')
            : '-',
      },
      { header: 'Số lượng', cell: (row) => row.quantity ?? 0 },
      { header: 'Đơn giá', cell: (row) => formatCurrencyVnd(row.unitCost ?? 0) },
    ],
    [productNameMap],
  );

  if (loading) return <LoadingState />;
  if (error || !data) {
    return (
      <ErrorState
        title='Chi tiết phiếu nhập kho'
        message={error || 'Không tìm thấy dữ liệu'}
        retry={load}
      />
    );
  }

  const receiptCode = data.receiptNo || data.code || data.id.slice(0, 8);
  const branchName = data.branchId ? branchNameMap[data.branchId] || data.branchId : '-';
  const warehouseName = data.warehouseId
    ? warehouseNameMap[data.warehouseId] || data.warehouseId
    : '-';
  const supplierLabel = data.supplierName || data.supplierId || 'Chưa chọn nhà cung cấp';
  const statusLabel = data.status ? STATUS_LABELS[data.status] || data.status : '-';

  return (
    <div data-testid='goods-receipt-detail-page' className='space-y-4'>
      <AppPageHeader
        title={`Chi tiết phiếu nhập ${receiptCode}`}
        description='Thông tin tổng quan và danh sách hàng hóa đã nhập kho.'
        actions={
          <Link to='/admin/goods-receipts' className='text-sm underline'>
            Quay lại danh sách
          </Link>
        }
      />

      <AppCard>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-2 xl:grid-cols-4'>
          <div>
            <span className='text-muted-foreground'>Nhà cung cấp:</span> {supplierLabel}
          </div>
          <div>
            <span className='text-muted-foreground'>Trạng thái:</span> {statusLabel}
          </div>
          <div>
            <span className='text-muted-foreground'>Chi nhánh:</span> {branchName}
          </div>
          <div>
            <span className='text-muted-foreground'>Kho nhập:</span> {warehouseName}
          </div>
          <div>
            <span className='text-muted-foreground'>Ngày nhận:</span>{' '}
            {data.receivedAt ? new Date(data.receivedAt).toLocaleDateString('vi-VN') : '-'}
          </div>
          <div className='md:col-span-2 xl:col-span-3'>
            <span className='text-muted-foreground'>Ghi chú:</span> {data.note || '-'}
          </div>
        </div>
      </AppCard>

      {(data.items || []).length === 0 ? (
        <EmptyState
          title='Phiếu chưa có dòng hàng'
          description='Không có dữ liệu sản phẩm để hiển thị.'
        />
      ) : (
        <AppTable<GoodsReceiptItem>
          tableTestId='goods-receipt-items-table'
          columns={columns}
          data={data.items || []}
          rowKey={(row) => row.id}
        />
      )}
    </div>
  );
};

export default GoodsReceiptDetailPage;
