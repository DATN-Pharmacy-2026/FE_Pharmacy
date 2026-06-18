import type { CartItem } from '@services/commerce/commerce.types';
import { publicInventoryApi } from '@services/operation/operation.api';

export const LOW_STOCK_THRESHOLD = 10;

export interface StockStatusDisplay {
  text: string;
  tone: 'success' | 'warning' | 'danger';
}

export interface StockIssue {
  productId: string;
  itemId?: string;
  productName: string;
  requestedQty: number;
  availableQty: number;
  message: string;
}

export const getStockStatusDisplay = (availableQty: number): StockStatusDisplay => {
  if (availableQty <= 0) {
    return { text: 'Tạm hết hàng', tone: 'danger' };
  }
  if (availableQty <= LOW_STOCK_THRESHOLD) {
    return { text: `Chỉ còn ${availableQty} sản phẩm`, tone: 'warning' };
  }
  return { text: 'Còn hàng', tone: 'success' };
};

export const getStockExceededMessage = (availableQty: number) =>
  `Sản phẩm này chỉ còn ${Math.max(availableQty, 0)}, vui lòng giảm số lượng.`;

export const mapStockIssues = (
  items: Array<Pick<CartItem, 'id' | 'productId' | 'quantity' | 'productName' | 'product'> & { product?: { name?: string } }>,
  verificationItems: Array<{ productId: string; quantity?: number; requestedQty?: number; availableQty: number; available: boolean }>,
): StockIssue[] => {
  const verificationMap = new Map(verificationItems.map((item) => [item.productId, item]));

  return items.flatMap((item) => {
    const verified = verificationMap.get(item.productId);
    if (!verified) return [];

    const requestedQty = Number(verified.requestedQty ?? verified.quantity ?? item.quantity ?? 0);
    const availableQty = Number(verified.availableQty ?? 0);

    if (requestedQty <= availableQty && verified.available) {
      return [];
    }

    return [{
      productId: item.productId,
      itemId: item.id,
      productName: item.productName || item.product?.name || item.productId,
      requestedQty,
      availableQty,
      message: getStockExceededMessage(availableQty),
    }];
  });
};

export const verifyCartStock = async (
  branchId: string,
  items: Array<Pick<CartItem, 'id' | 'productId' | 'quantity' | 'productName' | 'product'> & { product?: { name?: string } }>,
) => {
  if (!branchId || items.length === 0) {
    return [];
  }

  const verification = await publicInventoryApi.verifyCart({
    branchId,
    items: items.map((item) => ({
      productId: item.productId,
      quantity: Number(item.quantity ?? 0),
    })),
  });

  return mapStockIssues(items, verification.items ?? []);
};
