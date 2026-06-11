import apiClient from '@services/api/api-client';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';
import { getRuntimeEnv } from '@utils/runtime';
import {
  Category,
  Brand,
  Product,
  PaginatedResponse,
  QueryProductsParams,
  PaginationMeta,
  CreateProductPayload,
  UpdateProductPayload,
  ProductImage,
  CreateProductImagePayload,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CreateBrandPayload,
  UpdateBrandPayload,
} from './catalog.types';

// ── Mock toggle ─────────────────────────────────────────────────────────────
// Set VITE_USE_MOCK_CATALOG=false in .env to use real backend data.
// If the env variable is not set, mock data is used as a safe fallback during development.
const USE_MOCKS =
  getRuntimeEnv('VITE_USE_MOCK_CATALOG', import.meta.env.VITE_USE_MOCK_CATALOG || 'false') !== 'true';

import { MOCK_CATEGORIES, MOCK_BRANDS, MOCK_PRODUCTS } from './catalog.mock';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000')
  .replace(/\/api\/?$/, '')
  .replace(/\/+$/, '');

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.readAsDataURL(file);
  });

// ── Helper: client-side pagination for mock data ─────────────────────────────
function paginateMock<T>(
  items: T[],
  params?: { page?: number; limit?: number }
): PaginatedResponse<T> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paginatedItems = items.slice(start, start + limit);
  const meta: PaginationMeta = { page, limit, total, totalPages };
  return { items: paginatedItems, meta };
}

// ── Helper: client-side filtering for mock products ──────────────────────────
function filterMockProducts(params?: QueryProductsParams): Product[] {
  let results = [...MOCK_PRODUCTS];

  if (params?.search) {
    const s = params.search.toLowerCase();
    results = results.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        p.sku.toLowerCase().includes(s) ||
        (p.activeIngredient ?? '').toLowerCase().includes(s)
    );
  }
  if (params?.sku) {
    results = results.filter((p) =>
      p.sku.toLowerCase().includes(params.sku!.toLowerCase())
    );
  }
  if (params?.barcode) {
    results = results.filter((p) =>
      (p.barcode ?? '').toLowerCase().includes(params.barcode!.toLowerCase())
    );
  }
  if (params?.activeIngredient) {
    results = results.filter((p) =>
      (p.activeIngredient ?? '').toLowerCase().includes(params.activeIngredient!.toLowerCase())
    );
  }
  if (params?.useCase) {
    const keyword = params.useCase.toLowerCase();
    results = results.filter(
      (p) =>
        (p.description ?? '').toLowerCase().includes(keyword) ||
        (p.activeIngredient ?? '').toLowerCase().includes(keyword) ||
        (p.name ?? '').toLowerCase().includes(keyword)
    );
  }
  if (params?.categoryId) {
    results = results.filter((p) => p.categoryId === params.categoryId);
  }
  if (params?.brandId) {
    results = results.filter((p) => p.brandId === params.brandId);
  }
  if (params?.status) {
    results = results.filter((p) => p.status === params.status);
  }
  if (params?.requiresPrescription !== undefined) {
    results = results.filter(
      (p) => p.requiresPrescription === params.requiresPrescription
    );
  }
  if (params?.minPrice !== undefined) {
    results = results.filter((p) => p.basePrice >= params.minPrice!);
  }
  if (params?.maxPrice !== undefined) {
    results = results.filter((p) => p.basePrice <= params.maxPrice!);
  }
  if (params?.availability === 'in_stock') {
    results = results.filter((p) => p.status === 'ACTIVE');
  }
  if (params?.availability === 'out_of_stock') {
    results = results.filter((p) => p.status !== 'ACTIVE');
  }
  if (params?.availability === 'consult') {
    results = results.filter((p) => p.requiresPrescription);
  }

  if (params?.sortBy) {
    const multiplier = params.sortOrder === 'desc' ? -1 : 1;
    results.sort((a, b) => {
      if (params.sortBy === 'price') return (a.basePrice - b.basePrice) * multiplier;
      if (params.sortBy === 'name') return a.name.localeCompare(b.name) * multiplier;
      const aDate = new Date(a.createdAt).getTime();
      const bDate = new Date(b.createdAt).getTime();
      return (aDate - bDate) * multiplier;
    });
  }

  return results;
}

export const catalogService = {
  // ── Categories ─────────────────────────────────────────────────────────────
  getCategories: async (): Promise<Category[]> => {
    if (USE_MOCKS) return MOCK_CATEGORIES;
    const response = await apiClient.get<PaginatedResponse<Category>>('/categories');
    const payload = unwrapResponse<Category[] | PaginatedResponse<Category>>(response.data);
    return Array.isArray(payload) ? payload : payload.items;
  },

  getCategory: async (id: string): Promise<Category> => {
    if (USE_MOCKS) {
      const cat = MOCK_CATEGORIES.find((c) => c.id === id);
      if (!cat) throw new Error(`Category not found: ${id}`);
      return cat;
    }
    const response = await apiClient.get<Category>(`/categories/${id}`);
    return unwrapResponse<Category>(response.data);
  },

  createCategory: async (payload: CreateCategoryPayload): Promise<Category> => {
    const response = await apiClient.post<Category>('/categories', payload);
    return unwrapResponse<Category>(response.data);
  },

  updateCategory: async (id: string, payload: UpdateCategoryPayload): Promise<Category> => {
    const response = await apiClient.patch<Category>(`/categories/${id}`, payload);
    return unwrapResponse<Category>(response.data);
  },

  deleteCategory: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`);
  },

  // ── Brands ─────────────────────────────────────────────────────────────────
  getBrands: async (): Promise<Brand[]> => {
    if (USE_MOCKS) return MOCK_BRANDS;
    const response = await apiClient.get<PaginatedResponse<Brand>>('/brands');
    const payload = unwrapResponse<Brand[] | PaginatedResponse<Brand>>(response.data);
    return Array.isArray(payload) ? payload : payload.items;
  },

  getBrand: async (id: string): Promise<Brand> => {
    if (USE_MOCKS) {
      const brand = MOCK_BRANDS.find((b) => b.id === id);
      if (!brand) throw new Error(`Brand not found: ${id}`);
      return brand;
    }
    const response = await apiClient.get<Brand>(`/brands/${id}`);
    return unwrapResponse<Brand>(response.data);
  },

  createBrand: async (payload: CreateBrandPayload): Promise<Brand> => {
    const response = await apiClient.post<Brand>('/brands', payload);
    return unwrapResponse<Brand>(response.data);
  },

  updateBrand: async (id: string, payload: UpdateBrandPayload): Promise<Brand> => {
    const response = await apiClient.patch<Brand>(`/brands/${id}`, payload);
    return unwrapResponse<Brand>(response.data);
  },

  deleteBrand: async (id: string): Promise<void> => {
    await apiClient.delete(`/brands/${id}`);
  },

  // ── Products ───────────────────────────────────────────────────────────────
  /**
   * GET /products — all calls go through API Gateway only.
   * Falls back to mock data when VITE_USE_MOCK_CATALOG=true.
   */
  getProducts: async (params?: QueryProductsParams): Promise<PaginatedResponse<Product>> => {
    if (USE_MOCKS) {
      const filtered = filterMockProducts(params);
      return paginateMock(filtered, params);
    }
    const response = await apiClient.get<PaginatedResponse<Product>>('/products', { params });
    return unwrapPaginatedResponse<Product>(response.data);
  },

  getProduct: async (id: string): Promise<Product> => {
    if (USE_MOCKS) {
      const prod = MOCK_PRODUCTS.find((p) => p.id === id);
      if (!prod) throw new Error(`Product not found: ${id}`);
      return prod;
    }
    const response = await apiClient.get<Product>(`/products/${id}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductBySku: async (sku: string): Promise<Product> => {
    if (USE_MOCKS) {
      const prod = MOCK_PRODUCTS.find((p) => p.sku === sku);
      if (!prod) throw new Error(`Product not found by SKU: ${sku}`);
      return prod;
    }
    const response = await apiClient.get<Product>(`/products/sku/${sku}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductByBarcode: async (barcode: string): Promise<Product> => {
    if (USE_MOCKS) {
      const prod = MOCK_PRODUCTS.find((p) => p.barcode === barcode);
      if (!prod) throw new Error(`Product not found by barcode: ${barcode}`);
      return prod;
    }
    const response = await apiClient.get<Product>(`/products/barcode/${barcode}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductBySlug: async (slug: string): Promise<Product> => {
    if (USE_MOCKS) {
      const prod = MOCK_PRODUCTS.find((p) => p.slug === slug);
      if (!prod) throw new Error(`Product not found by slug: ${slug}`);
      return prod;
    }
    const response = await apiClient.get<Product>(`/products/slug/${slug}`);
    return unwrapResponse<Product>(response.data);
  },

  createProduct: async (payload: CreateProductPayload): Promise<Product> => {
    const response = await apiClient.post<Product>('/products', payload);
    return unwrapResponse<Product>(response.data);
  },

  uploadProductImage: async (file: File): Promise<string> => {
    const data = await readFileAsDataUrl(file);
    const response = await apiClient.post<{ url: string }>('/uploads/product-images', {
      fileName: file.name,
      mimeType: file.type,
      data,
    });
    const uploaded = unwrapResponse<{ url: string }>(response.data);
    return uploaded.url.startsWith('http') ? uploaded.url : `${API_ORIGIN}${uploaded.url}`;
  },

  addProductImage: async (productId: string, payload: CreateProductImagePayload): Promise<ProductImage> => {
    const response = await apiClient.post<ProductImage>(`/products/${productId}/images`, payload);
    return unwrapResponse<ProductImage>(response.data);
  },

  updateProduct: async (id: string, payload: UpdateProductPayload): Promise<Product> => {
    const response = await apiClient.patch<Product>(`/products/${id}`, payload);
    return unwrapResponse<Product>(response.data);
  },

  deleteProduct: async (id: string): Promise<void> => {
    await apiClient.delete(`/products/${id}`);
  },
};
