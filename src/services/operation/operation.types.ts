import type { PaginatedResponse } from '@services/api/response-normalizer';

export interface Branch { id: string; name: string; code?: string; address?: string; phone?: string; isActive?: boolean; status?: string; createdAt?: string; }
export interface Warehouse { id: string; name: string; code?: string; branchId?: string; address?: string; location?: string; isActive?: boolean; status?: string; createdAt?: string; }
export interface Supplier { id: string; code?: string; name: string; taxCode?: string; phone?: string; email?: string; address?: string; status?: string; createdAt?: string; }

export interface InventoryRow {
  id: string;
  productId?: string;
  productName?: string;
  sku?: string;
  barcode?: string;
  batchId?: string;
  batchCode?: string;
  batchNo?: string;
  lotCode?: string;
  lotNumber?: string;
  expiryDate?: string;
  quantity: number;
  reservedQuantity?: number;
  availableQuantity?: number;
  branchId?: string;
  warehouseId?: string;
  locationId?: string;
  updatedAt?: string;
  status?: string;
  batch?: {
    id?: string;
    batchNo?: string;
    expiryDate?: string;
    status?: string;
  };
  product?: {
    name?: string;
    sku?: string;
    barcode?: string;
  };
}

export interface BatchRow {
  id: string;
  batchCode?: string;
  batchNo?: string;
  productId?: string;
  productName?: string;
  quantity?: number;
  supplierId?: string;
  supplierName?: string;
  manufactureDate?: string;
  expiryDate?: string;
  status?: 'ACTIVE' | 'QUARANTINED' | 'EXPIRED';
  createdAt?: string;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  sku?: string;
  productNameSnapshot: string;
  quantity: number;
  unitCost: number;
  totalCost?: number;
  receivedQuantity?: number;
}

export interface PurchaseOrder {
  id: string;
  poNo?: string;
  code?: string;
  supplierId?: string;
  supplierName?: string;
  warehouseId?: string;
  branchId?: string;
  status?: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';
  totalAmount?: number;
  expectedDate?: string;
  orderedByUserId?: string;
  approvedByUserId?: string;
  items?: PurchaseOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GoodsReceiptItem {
  id: string;
  productId: string;
  batchId?: string;
  batchNo: string;
  expiryDate: string;
  manufactureDate?: string;
  quantity: number;
  unitCost: number;
}

export interface GoodsReceipt {
  id: string;
  receiptNo?: string;
  code?: string;
  purchaseOrderId?: string;
  supplierId?: string;
  supplierName?: string;
  warehouseId?: string;
  branchId?: string;
  status?: 'DRAFT' | 'RECEIVED' | 'CANCELLED';
  receivedAt?: string;
  note?: string;
  receivedByUserId?: string;
  items?: GoodsReceiptItem[];
  createdAt?: string;
  updatedAt?: string;
}

export type SupplierList = PaginatedResponse<Supplier>;

export interface StockTransferItem {
  id: string;
  productId: string;
  batchId: string;
  requestedQty: number;
  shippedQty?: number;
  receivedQty?: number;
}

export interface StockTransfer {
  id: string;
  transferNo?: string;
  code?: string;
  fromWarehouseId?: string;
  fromWarehouseName?: string;
  toWarehouseId?: string;
  toWarehouseName?: string;
  fromBranchId?: string;
  toBranchId?: string;
  status?: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'SHIPPED' | 'RECEIVED' | 'CANCELLED';
  requestedByUserId?: string;
  approvedByUserId?: string;
  items?: StockTransferItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface FefoItem { batchId?: string; batchCode?: string; expiryDate?: string; allocatedQuantity?: number; remainingQuantity?: number; }
export interface FefoPreviewResult {
  productId: string;
  warehouseId: string;
  requestedQty: number;
  allocatableQty: number;
  shortageQty: number;
  items: FefoItem[];
}
export interface FefoAllocationRecord {
  id: string;
  productId: string;
  orderType: string;
  orderId: string;
  orderItemId: string;
  warehouseId: string;
  branchId?: string;
  batchId: string;
  expiryDate: string;
  allocatedQty: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}
export interface PosOrderResult { id?: string; receiptId?: string; status?: string; }
export interface ReceiptParty {
  id?: string;
  code?: string;
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface ReceiptPrintItem {
  id?: string;
  productId?: string;
  sku?: string;
  productName?: string;
  productNameSnapshot?: string;
  unit?: string;
  unitName?: string;
  uom?: string;
  quantity?: number;
  unitPrice?: number;
  discountAmount?: number;
  totalAmount?: number;
  lineTotal?: number;
}

export interface ReceiptPrintPayment {
  id?: string;
  method?: string;
  status?: string;
  amount?: number;
  paidAt?: string;
  paymentCode?: string | null;
  transactionNo?: string | null;
  provider?: string | null;
}

export interface PosReceiptSummary {
  id?: string;
  code?: string;
  receiptCode?: string;
  receiptNo?: string;
  createdAt?: string;
  issuedAt?: string;
  payableAmount?: number;
  grandTotal?: number;
  totalAmount?: number;
  amount?: number;
}

export interface PosListPaymentItem {
  id?: string;
  method?: string;
  paymentMethod?: string;
  status?: string;
  paymentStatus?: string;
  amountPaid?: number;
  paidAmount?: number;
  cashReceived?: number;
  changeAmount?: number;
  cashChange?: number;
  change?: number;
  payableAmount?: number;
  orderTotal?: number;
  amount?: number;
  totalAmount?: number;
  grandTotal?: number;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string;
}

export interface PosOrderListItem {
  id?: string;
  orderNo?: string;
  orderCode?: string;
  posCode?: string;
  receiptId?: string;
  receiptCode?: string;
  customerName?: string;
  customerPhone?: string;
  cashierUserId?: string;
  cashierName?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  payments?: PosListPaymentItem[];
  receipt?: PosReceiptSummary;
  payableAmount?: number;
  amountPaid?: number;
  paidAmount?: number;
  cashReceived?: number;
  changeAmount?: number;
  cashChange?: number;
  change?: number;
  orderTotal?: number;
  amount?: number;
  grandTotal?: number;
  totalAmount?: number;
  createdAt?: string;
  updatedAt?: string;
  posOrder?: PosOrderListItem;
}

export interface PosPaymentListItem {
  id?: string;
  posOrderId?: string;
  orderNo?: string;
  orderCode?: string;
  posCode?: string;
  receiptId?: string;
  receiptCode?: string;
  customerName?: string;
  customerPhone?: string;
  cashierUserId?: string;
  cashierName?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  method?: string;
  amountPaid?: number;
  paidAmount?: number;
  cashReceived?: number;
  changeAmount?: number;
  cashChange?: number;
  change?: number;
  payableAmount?: number;
  orderTotal?: number;
  amount?: number;
  grandTotal?: number;
  totalAmount?: number;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string;
  payments?: PosListPaymentItem[];
  receipt?: PosReceiptSummary;
  posOrder?: PosOrderListItem;
}

export interface ReceiptPosOrder {
  id?: string;
  orderNo?: string;
  status?: string;
  subtotal?: number;
  discountTotal?: number;
  taxTotal?: number;
  shippingFee?: number;
  grandTotal?: number;
  amountPaid?: number;
  changeAmount?: number;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  items?: ReceiptPrintItem[];
  payments?: ReceiptPrintPayment[];
  posTerminal?: { id?: string; code?: string; name?: string };
  posSession?: { id?: string; openedAt?: string; closedAt?: string; status?: string };
}

export interface Receipt {
  id: string;
  code?: string;
  receiptNo?: string;
  totalAmount?: number;
  paymentMethod?: string;
  createdAt?: string;
  issuedAt?: string;
  issuedByUserId?: string;
  cashierName?: string;
  branch?: ReceiptParty;
  store?: ReceiptParty;
  posOrder?: ReceiptPosOrder;
}

export interface ReceiptPrintData {
  receipt: Receipt;
  branch?: ReceiptParty;
  store?: ReceiptParty;
  posOrder?: ReceiptPosOrder;
  items: ReceiptPrintItem[];
  payments: ReceiptPrintPayment[];
  onlineOrderDetailUnavailable?: boolean;
}

export type BranchList = PaginatedResponse<Branch>;
export type WarehouseList = PaginatedResponse<Warehouse>;
export type InventoryList = PaginatedResponse<InventoryRow>;
export type BatchList = PaginatedResponse<BatchRow>;
export type PurchaseOrderList = PaginatedResponse<PurchaseOrder>;
export type GoodsReceiptList = PaginatedResponse<GoodsReceipt>;
export type StockTransferList = PaginatedResponse<StockTransfer>;
export type ReceiptList = PaginatedResponse<Receipt>;
export type FefoAllocationList = PaginatedResponse<FefoAllocationRecord>;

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
