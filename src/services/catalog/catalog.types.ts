/**
 * Catalog Types — Commerce DB/ERD Source of Truth
 * DO NOT add inventory fields (quantity, stock, batch, etc.) — those belong to operation-service.
 */

export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'DISCONTINUED';

export interface Category {
  id: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  isActive: boolean;
  productCount?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  country?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Product entity following Commerce DB/ERD.
 * Inventory quantity is NOT included — it belongs to operation-service.
 */
export interface Product {
  id: string;
  categoryId: string;
  brandId?: string | null;
  sku: string;
  barcode?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  activeIngredient?: string | null;
  indication?: string | null;
  dosageForm?: string | null;
  strength?: string | null;
  registrationNumber?: string | null;
  requiresPrescription: boolean;
  unit: string;
  basePrice: number;
  minStockLevel?: number;
  status: ProductStatus | string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;

  // Relations (optionally included by backend)
  category?: Category;
  brand?: Brand;
  // Extended relations used by ProductDetailPage (not part of list task)
  images?: ProductImage[];
  variants?: ProductVariant[];
}

/**
 * Product image — used in detail view.
 * Not part of the Product List task (Phase 2B Task 1).
 */
export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  alt?: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface CreateProductImagePayload {
  url: string;
  alt?: string;
  sortOrder?: number;
}

/**
 * Product variant — used in detail view.
 * Not part of the Product List task (Phase 2B Task 1).
 */
export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface QueryProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  brandId?: string;
  status?: string;
  requiresPrescription?: boolean;
  activeIngredient?: string;
  barcode?: string;
  sku?: string;
  useCase?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'name' | 'price' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  availability?: 'in_stock' | 'out_of_stock' | 'consult';
}

export interface QueryCategoriesParams {
  page?: number;
  limit?: number;
  search?: string;
  parentId?: string;
  isActive?: boolean;
  sortBy?: 'createdAt' | 'productCount';
  sortOrder?: 'asc' | 'desc';
}

// ── Payload types (for create/edit — Phase 2B Task 2+) ──────────────────────

export interface CreateProductPayload {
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
}

export type UpdateProductPayload = Partial<CreateProductPayload>;

export interface CreateCategoryPayload {
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  isActive?: boolean;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export interface CreateBrandPayload {
  name: string;
  slug: string;
  country?: string | null;
  isActive?: boolean;
}

export type UpdateBrandPayload = Partial<CreateBrandPayload>;
