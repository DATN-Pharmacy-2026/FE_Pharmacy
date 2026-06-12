import apiClient from '@services/api/api-client';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';
import {
  Category,
  Brand,
  Product,
  PaginatedResponse,
  QueryProductsParams,
  CreateProductPayload,
  UpdateProductPayload,
  ProductImage,
  CreateProductImagePayload,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CreateBrandPayload,
  UpdateBrandPayload,
} from './catalog.types';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000')
  .replace(/\/api\/?$/, '')
  .replace(/\/+$/, '');

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Khong the doc file anh.'));
    reader.readAsDataURL(file);
  });

export const catalogService = {
  getCategories: async (): Promise<Category[]> => {
    const response = await apiClient.get<PaginatedResponse<Category>>('/categories');
    const payload = unwrapResponse<Category[] | PaginatedResponse<Category>>(response.data);
    return Array.isArray(payload) ? payload : payload.items;
  },

  getCategory: async (id: string): Promise<Category> => {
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

  getBrands: async (): Promise<Brand[]> => {
    const response = await apiClient.get<PaginatedResponse<Brand>>('/brands');
    const payload = unwrapResponse<Brand[] | PaginatedResponse<Brand>>(response.data);
    return Array.isArray(payload) ? payload : payload.items;
  },

  getBrand: async (id: string): Promise<Brand> => {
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

  getProducts: async (params?: QueryProductsParams): Promise<PaginatedResponse<Product>> => {
    const response = await apiClient.get<PaginatedResponse<Product>>('/products', { params });
    return unwrapPaginatedResponse<Product>(response.data);
  },

  getProduct: async (id: string): Promise<Product> => {
    const response = await apiClient.get<Product>(`/products/${id}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductBySku: async (sku: string): Promise<Product> => {
    const response = await apiClient.get<Product>(`/products/sku/${sku}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductByBarcode: async (barcode: string): Promise<Product> => {
    const response = await apiClient.get<Product>(`/products/barcode/${barcode}`);
    return unwrapResponse<Product>(response.data);
  },

  getProductBySlug: async (slug: string): Promise<Product> => {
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
