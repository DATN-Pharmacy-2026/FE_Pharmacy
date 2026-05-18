import type { PaginatedResponse } from '@services/catalog/catalog.types';

export interface Branch { id: string; name: string; code?: string; address?: string; phone?: string; isActive?: boolean; status?: string; createdAt?: string; }
export interface Warehouse { id: string; name: string; code?: string; branchId?: string; address?: string; location?: string; isActive?: boolean; status?: string; createdAt?: string; }
export interface InventoryRow { id: string; productId?: string; productName?: string; sku?: string; quantity: number; reservedQuantity?: number; availableQuantity?: number; branchId?: string; warehouseId?: string; status?: string; }
export interface BatchRow { id: string; batchCode?: string; productId?: string; productName?: string; quantity?: number; expiryDate?: string; status?: string; }
export interface PurchaseOrder { id: string; code?: string; status?: string; totalAmount?: number; createdAt?: string; }
export interface GoodsReceipt { id: string; code?: string; status?: string; createdAt?: string; }
export interface StockTransfer { id: string; code?: string; status?: string; createdAt?: string; }
export interface FefoItem { batchId?: string; batchCode?: string; expiryDate?: string; allocatedQuantity?: number; remainingQuantity?: number; }
export interface PosOrderResult { id?: string; receiptId?: string; status?: string; }
export interface Receipt { id: string; code?: string; totalAmount?: number; paymentMethod?: string; createdAt?: string; cashierName?: string; }

export type BranchList = PaginatedResponse<Branch>;
export type WarehouseList = PaginatedResponse<Warehouse>;
export type InventoryList = PaginatedResponse<InventoryRow>;
export type BatchList = PaginatedResponse<BatchRow>;
export type PurchaseOrderList = PaginatedResponse<PurchaseOrder>;
export type GoodsReceiptList = PaginatedResponse<GoodsReceipt>;
export type StockTransferList = PaginatedResponse<StockTransfer>;
export type ReceiptList = PaginatedResponse<Receipt>;

export interface BranchMutationPayload {
  name: string;
  code?: string;
  address?: string;
  phone?: string;
  isActive?: boolean;
}

export interface WarehouseMutationPayload {
  name: string;
  code?: string;
  branchId?: string;
  address?: string;
  location?: string;
  isActive?: boolean;
}
