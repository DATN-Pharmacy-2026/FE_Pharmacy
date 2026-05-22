import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';
import type {
  BatchList,
  Branch,
  BranchMutationPayload,
  BranchList,
  FefoItem,
  GoodsReceipt,
  GoodsReceiptList,
  InventoryList,
  InventoryRow,
  PosOrderResult,
  PurchaseOrder,
  PurchaseOrderList,
  Receipt,
  ReceiptList,
  StockTransfer,
  StockTransferList,
  Warehouse,
  WarehouseMutationPayload,
  WarehouseList,
} from './operation.types';

const asPaginated = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

export const branchApi = {
  async list(params: any = {}): Promise<BranchList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.branches, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated<Branch>(payload) : unwrapPaginatedResponse<Branch>(payload);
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
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated<Warehouse>(payload) : unwrapPaginatedResponse<Warehouse>(payload);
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

export const inventoryApi = {
  async list(params: any = {}): Promise<InventoryList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.inventory, { params });
    return unwrapPaginatedResponse<InventoryRow>(res.data);
  },
};

export const batchApi = {
  async list(params: any = {}): Promise<BatchList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.batches, { params });
    return unwrapPaginatedResponse(res.data);
  },
};

export const purchaseOrderApi = {
  async list(params: any = {}): Promise<PurchaseOrderList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.purchaseOrders, { params });
    return unwrapPaginatedResponse<PurchaseOrder>(res.data);
  },
  async detail(id: string): Promise<PurchaseOrder> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.purchaseOrders}/${id}`);
    return unwrapResponse<PurchaseOrder>(res.data);
  },
};

export const goodsReceiptApi = {
  async list(params: any = {}): Promise<GoodsReceiptList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.goodsReceipts, { params });
    return unwrapPaginatedResponse<GoodsReceipt>(res.data);
  },
  async detail(id: string): Promise<GoodsReceipt> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.goodsReceipts}/${id}`);
    return unwrapResponse<GoodsReceipt>(res.data);
  },
};

export const stockTransferApi = {
  async list(params: any = {}): Promise<StockTransferList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.stockTransfers, { params });
    return unwrapPaginatedResponse<StockTransfer>(res.data);
  },
  async detail(id: string): Promise<StockTransfer> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.stockTransfers}/${id}`);
    return unwrapResponse<StockTransfer>(res.data);
  },
};

export const fefoApi = {
  async check(payload: { productId: string; quantity: number; branchId?: string; warehouseId?: string }): Promise<FefoItem[]> {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.fefo}/allocate`, payload);
    const data = unwrapResponse<any>(res.data);
    return Array.isArray(data) ? data : data.items || [];
  },
};

export const posApi = {
  async submit(payload: any): Promise<PosOrderResult> {
    const res = await apiClient.post(API_ENDPOINTS.operation.posOrders, payload);
    return unwrapResponse<PosOrderResult>(res.data);
  },
};

export const receiptApi = {
  async list(params: any = {}): Promise<ReceiptList> {
    const res = await apiClient.get(API_ENDPOINTS.operation.receipts, { params });
    return unwrapPaginatedResponse<Receipt>(res.data);
  },
  async detail(id: string): Promise<Receipt> {
    const res = await apiClient.get(`${API_ENDPOINTS.operation.receipts}/${id}`);
    return unwrapResponse<Receipt>(res.data);
  },
};

export const storeVerifyApi = {
  async verify(payload: { barcode: string }) {
    const res = await apiClient.post(`${API_ENDPOINTS.operation.verification}/barcode`, payload);
    return unwrapResponse<any>(res.data);
  },
};
