import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';
import type { PaginatedResponse } from '@services/api/response-normalizer';
import type {
  BatchList,
  Branch,
  BranchMutationPayload,
  BranchList,
  FefoItem,
  FefoPreviewResult,
  FefoAllocationList,
  FefoAllocationRecord,
  GoodsReceipt,
  GoodsReceiptList,
  InventoryList,
  InventoryRow,
  PosOrderResult,
  PurchaseOrder,
  PurchaseOrderList,
  Receipt,
  ReceiptPrintData,
  ReceiptList,
  StockTransfer,
  StockTransferList,
  Supplier,
  SupplierList,
  Warehouse,
  WarehouseMutationPayload,
  WarehouseList,
} from './operation.types';

const unwrapCount = (rawData: unknown): number => {
  const data = unwrapResponse<unknown>(rawData);
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const candidate = data as Record<string, unknown>;
    if (Array.isArray(candidate.items)) return Number((candidate.meta as Record<string, unknown> | undefined)?.total ?? candidate.items.length ?? 0);
    if (typeof candidate.total === 'number') return candidate.total;
    if (typeof candidate.count === 'number') return candidate.count;
  }
  return 0;
};

const asPaginated = <T>(items: T[]): PaginatedResponse<T> => ({
  items,
  meta: { page: 1, limit: 20, total: items.length, totalPages: 1 },
});

const emptyPaginated = <T>(): PaginatedResponse<T> => ({
  items: [],
  meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
});

/**
 * Safely unwrap a paginated response, handling edge cases where the
 * backend might wrap data differently or return an empty / non-standard shape.
 */
function safePaginatedUnwrap<T>(rawData: unknown): PaginatedResponse<T> {
  const data = unwrapResponse<unknown>(rawData);
  if (!data || typeof data !== 'object') return emptyPaginated<T>();
  const candidate = data as Record<string, unknown>;

  // Standard shape: { items: [...], meta: {...} }
  if (Array.isArray(candidate.items) && candidate.meta && typeof candidate.meta === 'object') {
    const meta = candidate.meta as Record<string, unknown>;
    return {
      items: candidate.items as T[],
      meta: {
        page: Number(meta.page ?? 1),
        limit: Number(meta.limit ?? 20),
        total: Number(meta.total ?? 0),
        totalPages: Number(meta.totalPages ?? 1),
      },
    };
  }

  // Flat array shape
  if (Array.isArray(data)) {
    return asPaginated<T>(data as T[]);
  }

  // Wrapped in data.data
  if (candidate.data && typeof candidate.data === 'object') {
    return safePaginatedUnwrap<T>(candidate.data);
  }

  return emptyPaginated<T>();
}

const normalizeInventoryRow = (row: InventoryRow & {
  quantityOnHand?: number;
  quantityReserved?: number;
  quantityAvailable?: number;
}): InventoryRow => ({
  ...row,
  productName: row.productName ?? row.product?.name,
  sku: row.sku ?? row.product?.sku,
  barcode: row.barcode ?? row.product?.barcode,
  batchId: row.batchId ?? row.batch?.id,
  batchCode:
    row.batchCode ??
    row.lotCode ??
    row.lotNumber ??
    row.batchNo ??
    row.batch?.batchNo,
  batchNo: row.batchNo ?? row.batch?.batchNo,
  expiryDate: row.expiryDate ?? row.batch?.expiryDate,
  quantity: Number(row.quantity ?? row.quantityOnHand ?? 0),
  reservedQuantity: Number(row.reservedQuantity ?? row.quantityReserved ?? 0),
  availableQuantity: Number(
    row.availableQuantity ??
    row.quantityAvailable ??
    row.quantity ??
    row.quantityOnHand ??
    0
  ),
});

export const branchApi = {
  async list(params: any = {}): Promise<BranchList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.branches, { params });
    return safePaginatedUnwrap<Branch>(res.data);
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.operation.branches}/${id}`);
  },
  async create(payload: BranchMutationPayload): Promise<Branch> {
    const res = await apiClient.post(API_ENDPOINTS.operation.branches, payload);
    return unwrapResponse<Branch>(res.data);
  },
  async update(id: string, payload: Partial<BranchMutationPayload>): Promise<Branch> {
    const res = await apiClient.patch(`${API_ENDPOINTS.operation.branches}/${id}`, payload);
    return unwrapResponse<Branch>(res.data);
  },
};

export const warehouseApi = {
  async list(params: any = {}): Promise<WarehouseList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.warehouses, { params });
    return safePaginatedUnwrap<Warehouse>(res.data);
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.operation.warehouses}/${id}`);
  },
  async create(payload: WarehouseMutationPayload): Promise<Warehouse> {
    const res = await apiClient.post(API_ENDPOINTS.operation.warehouses, payload);
    return unwrapResponse<Warehouse>(res.data);
  },
  async update(id: string, payload: Partial<WarehouseMutationPayload>): Promise<Warehouse> {
    const res = await apiClient.patch(`${API_ENDPOINTS.operation.warehouses}/${id}`, payload);
    return unwrapResponse<Warehouse>(res.data);
  },
};

export const supplierApi = {
  async list(params: any = {}): Promise<SupplierList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.suppliers, { params });
    return safePaginatedUnwrap<Supplier>(res.data);
  },
};

export const inventoryApi = {
  async list(params: any = {}): Promise<InventoryList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.inventory, { params });
    const result = safePaginatedUnwrap<InventoryRow>(res.data);
    return {
      ...result,
      items: result.items.map(normalizeInventoryRow),
    };
  },
  async lowStock(params: any = {}): Promise<number> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.inventory}/low-stock`, { params });
    return unwrapCount(res.data);
  },
  async expiring(params: any = {}): Promise<number> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.inventory}/expiring`, { params });
    return unwrapCount(res.data);
  },
};

export const publicInventoryApi = {
  async availability(params: { productId: string; branchId: string; quantity?: number }) {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.publicInventory}/availability`, { params });
    return unwrapResponse<{
      productId: string;
      branchId: string;
      requestedQty: number;
      availableQty: number;
      available: boolean;
      warehouses: Array<{ id: string; code?: string; name?: string; availableQty: number }>;
    }>(res.data);
  },
  async verifyCart(payload: { branchId: string; items: Array<{ productId: string; quantity: number }> }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.publicInventory}/verify-cart`, payload);
    return unwrapResponse<{
      available: boolean;
      branchId: string;
      warehouseId?: string | null;
      items: Array<{ productId: string; quantity?: number; requestedQty?: number; availableQty: number; available: boolean }>;
    }>(res.data);
  },
};

export const batchApi = {
  async list(params: any = {}): Promise<BatchList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.batches, { params });
    return safePaginatedUnwrap(res.data);
  },
};

export const purchaseOrderApi = {
  async list(params: any = {}): Promise<PurchaseOrderList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.purchaseOrders, { params });
    return safePaginatedUnwrap<PurchaseOrder>(res.data);
  },
  async detail(id: string): Promise<PurchaseOrder> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.purchaseOrders}/${id}`);
    return unwrapResponse<PurchaseOrder>(res.data);
  },
  async create(payload: any): Promise<PurchaseOrder> {
    const res = await apiClient.post(API_ENDPOINTS.operation.purchaseOrders, payload);
    return unwrapResponse<PurchaseOrder>(res.data);
  },
  async updateStatus(id: string, payload: { status: string; note?: string }): Promise<PurchaseOrder> {
    const res = await apiClient.patch(`${API_ENDPOINTS.operation.purchaseOrders}/${id}/status`, payload);
    return unwrapResponse<PurchaseOrder>(res.data);
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.operation.purchaseOrders}/${id}`);
  },
};

export const goodsReceiptApi = {
  async list(params: any = {}): Promise<GoodsReceiptList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.goodsReceipts, { params });
    return safePaginatedUnwrap<GoodsReceipt>(res.data);
  },
  async detail(id: string): Promise<GoodsReceipt> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.goodsReceipts}/${id}`);
    return unwrapResponse<GoodsReceipt>(res.data);
  },
  async create(payload: any): Promise<GoodsReceipt> {
    const res = await apiClient.post(API_ENDPOINTS.operation.goodsReceipts, payload);
    return unwrapResponse<GoodsReceipt>(res.data);
  },
  async updateStatus(id: string, payload: { status: string; receivedAt?: string }): Promise<GoodsReceipt> {
    const res = await apiClient.patch(`${API_ENDPOINTS.operation.goodsReceipts}/${id}/status`, payload);
    return unwrapResponse<GoodsReceipt>(res.data);
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.operation.goodsReceipts}/${id}`);
  },
};

export const stockTransferApi = {
  async list(params: any = {}): Promise<StockTransferList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.stockTransfers, { params });
    return safePaginatedUnwrap<StockTransfer>(res.data);
  },
  async detail(id: string): Promise<StockTransfer> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.stockTransfers}/${id}`);
    return unwrapResponse<StockTransfer>(res.data);
  },
  async create(payload: any): Promise<StockTransfer> {
    const res = await apiClient.post(API_ENDPOINTS.operation.stockTransfers, payload);
    return unwrapResponse<StockTransfer>(res.data);
  },
  async approve(id: string, payload?: { note?: string }): Promise<StockTransfer> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.stockTransfers}/${id}/approve`, payload ?? {});
    return unwrapResponse<StockTransfer>(res.data);
  },
  async ship(id: string, payload?: any): Promise<StockTransfer> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.stockTransfers}/${id}/ship`, payload ?? {});
    return unwrapResponse<StockTransfer>(res.data);
  },
  async receive(id: string, payload?: any): Promise<StockTransfer> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.stockTransfers}/${id}/receive`, payload ?? {});
    return unwrapResponse<StockTransfer>(res.data);
  },
  async cancel(id: string, payload?: { reason?: string }): Promise<StockTransfer> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.stockTransfers}/${id}/cancel`, payload ?? {});
    return unwrapResponse<StockTransfer>(res.data);
  },
};

export const fefoApi = {
  async preview(payload: { productId: string; quantity: number; branchId?: string; warehouseId?: string; excludeExpired?: boolean }): Promise<FefoPreviewResult> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.fefo}/preview`, payload);
    const data = unwrapResponse<any>(res.data);
    const items = Array.isArray(data?.items) ? data.items : [];
    return {
      productId: data?.productId ?? payload.productId,
      warehouseId: data?.warehouseId ?? payload.warehouseId ?? '',
      requestedQty: Number(data?.requestedQty ?? payload.quantity),
      allocatableQty: Number(data?.allocatableQty ?? 0),
      shortageQty: Number(data?.shortageQty ?? 0),
      items: items.map((item: any) => ({
        batchId: item.batchId,
        batchCode: item.batchCode,
        expiryDate: item.expiryDate,
        allocatedQuantity: Number(item.allocatedQuantity ?? item.allocatedQty ?? 0),
        remainingQuantity: Number(item.remainingQuantity ?? item.quantityAvailable ?? 0),
      })),
    };
  },
  async check(payload: { productId: string; quantity: number; branchId?: string; warehouseId?: string }): Promise<FefoItem[]> {
    const data = await this.preview(payload);
    return data.items;
  },
  async allocate(payload: { productId: string; orderType: string; orderId: string; orderItemId: string; quantity: number; branchId?: string; warehouseId?: string; strict?: boolean; excludeExpired?: boolean }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.fefo}/allocate`, payload);
    const data = unwrapResponse<any>(res.data);
    return Array.isArray(data) ? data : data.items || [];
  },
  async listAllocations(params: any = {}): Promise<FefoAllocationList> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.fefo}/allocations`, { params });
    return safePaginatedUnwrap<FefoAllocationRecord>(res.data);
  },
  async getAllocation(id: string): Promise<FefoAllocationRecord> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.fefo}/allocations/${id}`);
    return unwrapResponse<FefoAllocationRecord>(res.data);
  },
};

export const posApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.posOrders, { params });
    return safePaginatedUnwrap<any>(res.data);
  },
  async submit(payload: any): Promise<PosOrderResult> {
    const res = await apiClient.post(API_ENDPOINTS.operation.posOrders, payload);
    return unwrapResponse<PosOrderResult>(res.data);
  },
};

export const posPaymentApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.posPayments, { params });
    return safePaginatedUnwrap<any>(res.data);
  },
};

export const storeApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.stores, { params });
    return safePaginatedUnwrap<any>(res.data);
  },
};

export const posTerminalApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.posTerminals, { params });
    return safePaginatedUnwrap<any>(res.data);
  },
};

export const posSessionApi = {
  async list(params: { page?: number; limit?: number; branchId?: string; cashierUserId?: string; status?: string } = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.posSessions, { params });
    return safePaginatedUnwrap<any>(res.data);
  },
  async myDashboard(params: { branchId?: string; storeId?: string; posTerminalId?: string; dateFrom?: string; dateTo?: string } = {}) {
    const res = await apiClient.get(API_ENDPOINTS.operation.posMyDashboard, { params });
    return unwrapResponse<any>(res.data);
  },
  async current(params: { branchId?: string; storeId?: string; posTerminalId?: string } = {}) {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.posSessions}/current`, { params });
    return unwrapResponse<any>(res.data);
  },
  async open(payload: { branchId: string; storeId: string; posTerminalId: string; openingCash: number }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.posSessions}/open`, payload);
    return unwrapResponse<any>(res.data);
  },
  async close(id: string, payload: { closingCash: number }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.posSessions}/${id}/close`, payload);
    return unwrapResponse<any>(res.data);
  },
};

export const receiptApi = {
  async list(params: any = {}): Promise<ReceiptList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.receipts, { params });
    return safePaginatedUnwrap<Receipt>(res.data);
  },
  async detail(id: string): Promise<Receipt> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.receipts}/${id}`);
    return unwrapResponse<Receipt>(res.data);
  },
  async printData(id: string): Promise<ReceiptPrintData> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.receipts}/${id}/print-data`);
    return unwrapResponse<ReceiptPrintData>(res.data);
  },
};

export const storeVerifyApi = {
  async verify(payload: { barcode: string }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.verification}/barcode`, payload);
    return unwrapResponse<any>(res.data);
  },
};
