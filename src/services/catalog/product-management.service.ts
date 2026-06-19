import { inventoryApi, goodsReceiptApi } from '@services/operation/operation.api';
import { catalogService } from './catalog.service';
import type { Product, ProductStatus } from './catalog.types';
import { getProductImageUrl, toRelativeUploadUrl } from './catalog.utils';

export class ProductActivationStockError extends Error {
  code = 'PRODUCT_STOCK_REQUIRED';
  productId: string;
  productName?: string;
  sku?: string;

  constructor(params: { productId: string; productName?: string; sku?: string }) {
    super('Không thể kích hoạt sản phẩm khi chưa có tồn kho.');
    this.name = 'ProductActivationStockError';
    this.productId = params.productId;
    this.productName = params.productName;
    this.sku = params.sku;
  }
}

export interface ManagedProductFormData {
  categoryId: string;
  brandId?: string;
  sku: string;
  barcode?: string;
  name: string;
  slug: string;
  description?: string;
  activeIngredient?: string;
  dosageForm?: string;
  strength?: string;
  registrationNumber?: string;
  requiresPrescription: boolean;
  unit: string;
  basePrice: number;
  minStockLevel?: number;
  status?: ProductStatus;
  imageUrl?: string;
  imageAlt?: string;
  imageFile?: File;
  createInitialStock?: boolean;
  branchId?: string;
  warehouseId?: string;
  supplierId?: string;
  batchNo?: string;
  manufactureDate?: string;
  expiryDate?: string;
  initialQuantity?: number;
  unitCost?: number;
}

const splitFormData = (data: ManagedProductFormData) => {
  const {
    imageUrl,
    imageAlt,
    imageFile,
    createInitialStock,
    branchId,
    warehouseId,
    supplierId,
    batchNo,
    manufactureDate,
    expiryDate,
    initialQuantity,
    unitCost,
    ...productPayload
  } = data;

  const normalizedProductPayload = {
    ...productPayload,
    brandId: productPayload.brandId?.trim() ? productPayload.brandId.trim() : undefined,
    barcode: productPayload.barcode?.trim() ? productPayload.barcode.trim() : undefined,
    name: productPayload.name.trim(),
    slug: productPayload.slug.trim(),
    sku: productPayload.sku.trim(),
    description: productPayload.description?.trim() || undefined,
    activeIngredient: productPayload.activeIngredient?.trim() || undefined,
    dosageForm: productPayload.dosageForm?.trim() || undefined,
    strength: productPayload.strength?.trim() || undefined,
    registrationNumber: productPayload.registrationNumber?.trim() || undefined,
    unit: productPayload.unit.trim(),
  };

  return {
    productPayload: normalizedProductPayload,
    inventory: {
      createInitialStock,
      branchId,
      warehouseId,
      supplierId,
      batchNo,
      manufactureDate,
      expiryDate,
      initialQuantity,
      unitCost,
    },
    imageUrl,
    imageAlt,
    imageFile,
  };
};

const saveImage = async (
  product: Product,
  imageUrl?: string,
  imageAlt?: string,
  imageFile?: File,
) => {
  const resolvedImageUrl = imageFile
    ? await catalogService.uploadProductImage(imageFile)
    : toRelativeUploadUrl(imageUrl?.trim()) || imageUrl?.trim();
  if (!resolvedImageUrl) return;

  if (resolvedImageUrl === (toRelativeUploadUrl(getProductImageUrl(product)) || getProductImageUrl(product))) {
    return;
  }

  await catalogService.addProductImage(product.id, {
    url: resolvedImageUrl,
    alt: imageAlt?.trim() || product.name,
    sortOrder: 0,
  });
};

export const productManagementService = {
  async create(data: ManagedProductFormData): Promise<Product> {
    const { productPayload, inventory, imageUrl, imageAlt, imageFile } = splitFormData(data);
    const desiredStatus = productPayload.status ?? 'DRAFT';

    if (desiredStatus === 'ACTIVE' && !inventory.createInitialStock) {
      throw new Error('Sản phẩm ở trạng thái Đang bán phải có tồn kho ban đầu.');
    }

    const product = await catalogService.createProduct({
      ...productPayload,
      status: 'DRAFT',
    });
    await saveImage(product, imageUrl, imageAlt, imageFile);

    if (inventory.createInitialStock) {
      if (
        !inventory.branchId ||
        !inventory.warehouseId ||
        !inventory.batchNo ||
        !inventory.manufactureDate ||
        !inventory.expiryDate ||
        Number(inventory.initialQuantity || 0) <= 0
      ) {
        throw new Error('Vui lòng nhập đầy đủ thông tin tồn kho ban đầu.');
      }

      if (new Date(inventory.manufactureDate) >= new Date(inventory.expiryDate)) {
        throw new Error('Ngày sản xuất phải trước hạn sử dụng.');
      }

      const receipt = await goodsReceiptApi.create({
        branchId: inventory.branchId,
        warehouseId: inventory.warehouseId,
        supplierId: inventory.supplierId,
        receivedAt: new Date().toISOString(),
        note: `Nhập tồn ban đầu khi tạo sản phẩm ${product.sku}`,
        items: [
          {
            productId: product.id,
            batchNo: inventory.batchNo,
            manufactureDate: inventory.manufactureDate,
            expiryDate: inventory.expiryDate,
            quantity: Number(inventory.initialQuantity),
            unitCost: Number(inventory.unitCost ?? product.basePrice ?? 0),
          },
        ],
      });

      await goodsReceiptApi.updateStatus(receipt.id, {
        status: 'RECEIVED',
        receivedAt: new Date().toISOString(),
      });
    }

    if (desiredStatus !== 'DRAFT') {
      return catalogService.updateProduct(product.id, { status: desiredStatus });
    }
    return product;
  },

  async update(id: string, data: ManagedProductFormData): Promise<Product> {
    const { productPayload, imageUrl, imageAlt, imageFile } = splitFormData(data);
    if (productPayload.status === 'ACTIVE') {
      const inventory = await inventoryApi.list({
        page: 1,
        limit: 100,
        productId: id,
        hasAvailableQuantity: true,
      });
      const available = inventory.items.reduce(
        (total, item) => total + Number(item.availableQuantity ?? item.quantity ?? 0),
        0,
      );
      if (available <= 0) {
        throw new ProductActivationStockError({
          productId: id,
          productName: productPayload.name,
          sku: productPayload.sku,
        });
      }
    }

    const product = await catalogService.updateProduct(id, productPayload);
    await saveImage(product, imageUrl, imageAlt, imageFile);
    return product;
  },
};
