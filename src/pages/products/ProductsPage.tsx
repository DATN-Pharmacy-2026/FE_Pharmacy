import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { catalogService } from '@services/catalog/catalog.service';
import { Product, PaginationMeta, QueryProductsParams } from '@services/catalog/catalog.types';
import { AppPageHeader, AppCard, AppPagination, ErrorState, EmptyState, AppButton, LoadingState } from '@components/common';
import { POPULAR_KEYWORDS } from '@constants/search';
import { ROUTE_PATHS } from '@routes/route-paths';
import ProductTable from './components/ProductTable';
import ProductFilters from './components/ProductFilters';
import ProductListToolbar from './components/ProductListToolbar';
import { useSeo } from '@hooks/useSeo';
import PublicProductGrid from './components/PublicProductGrid';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ProductForm, { ProductFormValues } from './components/ProductForm';
import { useToast } from '@stores/toast.store';
import { getErrorMessage } from '@utils/formatters';

const DEFAULT_LIMIT = 10;
const PUBLIC_DEFAULT_STATUS = 'ACTIVE';

const ProductsPage: React.FC = () => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAdminPage = location.pathname.startsWith('/admin/');

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [filterParams, setFilterParams] = useState<QueryProductsParams>({
    page: 1,
    limit: DEFAULT_LIMIT,
    status: isAdminPage ? undefined : PUBLIC_DEFAULT_STATUS,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const toast = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  const handleFormSubmit = async (data: ProductFormValues) => {
    try {
      setIsFormSubmitting(true);
      const { imageUrl, imageAlt, ...productPayload } = data;
      if (editingProduct) {
        const updatedProduct = await catalogService.updateProduct(editingProduct.id, productPayload);
        if (imageUrl?.trim()) {
          await catalogService.addProductImage(editingProduct.id, {
            url: imageUrl.trim(),
            alt: imageAlt?.trim() || updatedProduct.name,
            sortOrder: 0,
          });
        }
        toast.push('Cap nhat san pham thanh cong.', 'success');
      } else {
        const newProduct = await catalogService.createProduct(productPayload);
        if (imageUrl?.trim()) {
          await catalogService.addProductImage(newProduct.id, {
            url: imageUrl.trim(),
            alt: imageAlt?.trim() || newProduct.name,
            sortOrder: 0,
          });
        }
        toast.push('Tao san pham thanh cong.', 'success');
      }
      setIsFormOpen(false);
      setEditingProduct(null);
      handleRefresh();
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        toast.push('Bạn không có quyền tạo/cập nhật sản phẩm.', 'error');
      } else {
        toast.push(getErrorMessage(error), 'error');
      }
    } finally {
      setIsFormSubmitting(false);
    }
  };

  const fetchProducts = useCallback(async (params: QueryProductsParams) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await catalogService.getProducts(params);
      setProducts(data.items);
      setMeta(data.meta);
    } catch (err) {
      console.error('Failed to fetch products', err);
      setError(err instanceof Error ? err.message : 'Failed to load products.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts(filterParams);
  }, [fetchProducts, filterParams]);

  useEffect(() => {
    const q = searchParams.get('q');
    const useCase = searchParams.get('useCase');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const availability = searchParams.get('availability');
    const sortBy = searchParams.get('sortBy');
    const sortOrder = searchParams.get('sortOrder');
    const requiresPrescription = searchParams.get('requiresPrescription');
    if (!isAdminPage) {
      setFilterParams((prev) => ({
        ...prev,
        page: 1,
        status: PUBLIC_DEFAULT_STATUS,
        categoryId: undefined,
        brandId: undefined,
        search: q || useCase || undefined,
        useCase: useCase || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        availability: (availability as QueryProductsParams['availability']) || undefined,
        sortBy: (sortBy as QueryProductsParams['sortBy']) || prev.sortBy,
        sortOrder: (sortOrder as QueryProductsParams['sortOrder']) || prev.sortOrder,
        requiresPrescription: requiresPrescription === 'true' ? true : undefined,
      }));
    }
  }, [searchParams, isAdminPage]);

  const handleFilter = (params: QueryProductsParams) => {
    const next = {
      ...params,
      page: 1,
      limit: DEFAULT_LIMIT,
      status: isAdminPage ? params.status : PUBLIC_DEFAULT_STATUS,
    };
    setFilterParams(next);
  };

  const handlePageChange = (page: number) => {
    const next = { ...filterParams, page };
    setFilterParams(next);
  };

  const handleRefresh = () => {
    fetchProducts(filterParams);
  };

  const queryKeyword = searchParams.get('q')?.trim() || searchParams.get('useCase')?.trim() || '';
  const isSearchMode = !isAdminPage && queryKeyword.length > 0;
  useSeo(
    isSearchMode ? `Tìm kiếm: ${queryKeyword} | PharmPlus` : 'Danh sách sản phẩm | PharmPlus',
    isSearchMode ? `Ket qua tim kiem cho tu khoa ${queryKeyword}.` : 'Danh sach thuoc va san pham cham soc suc khoe.',
  );

  return (
    <div data-testid={isAdminPage ? 'admin-products-page' : 'public-product-list-page'} className={isAdminPage ? 'space-y-5' : 'public-catalog-page'}>
      {/* Page Header */}
      <AppPageHeader
        title={isSearchMode ? `Ket qua tim kiem: "${queryKeyword}"` : t('products.title')}
        description={isSearchMode ? 'Tìm theo tên sản phẩm và hoạt chất.' : t('products.description')}
        actions={
          <ProductListToolbar
            totalCount={meta.total}
            isLoading={isLoading}
            onRefresh={handleRefresh}
            onAddClick={() => {
              setEditingProduct(null);
              setIsFormOpen(true);
            }}
          />
        }
      />

      {!isAdminPage && (
        <div className="public-breadcrumb">Trang chu / Sản phẩm {isSearchMode ? `/ Tìm kiếm: ${queryKeyword}` : ''}</div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <ErrorState
          title="Failed to load products"
          message={error}
          retry={handleRefresh}
        />
      )}

      {isAdminPage && (
        <>
          <div data-testid="product-filters">
            <ProductFilters onFilter={handleFilter} isLoading={isLoading} />
          </div>

          {isLoading && products.length === 0 ? (
            <AppCard noPadding>
              <LoadingState variant="table" className="p-6" />
            </AppCard>
          ) : products.length > 0 ? (
            <div className="space-y-4">
              <ProductTable
                products={products}
                isLoading={isLoading}
                onEdit={(prod) => {
                  setEditingProduct(prod);
                  setIsFormOpen(true);
                }}
              />
              {meta.total > 0 && (
                <AppPagination
                  page={meta.page}
                  total={meta.total}
                  limit={meta.limit}
                  totalPages={meta.totalPages}
                  onPageChange={handlePageChange}
                />
              )}
            </div>
          ) : (
            <EmptyState
              title="Không tìm thấy sản phẩm"
              description="Thu thu khoa khac hoac chon tu khoa pho bien ben duoi."
              action={(
                <div data-testid="public-empty-search-result" className="flex flex-wrap items-center justify-center gap-2">
                  {POPULAR_KEYWORDS.map((item) => (
                    <Link key={item} to={`${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(item)}`}>
                      <AppButton variant="outline" size="sm">{item}</AppButton>
                    </Link>
                  ))}
                </div>
              )}
            />
          )}
        </>
      )}

      {!isAdminPage && !error && (
        <div className="public-catalog-layout">
          <aside className="public-filter-panel public-head-desktop-only" data-testid="product-filters">
            <ProductFilters onFilter={handleFilter} isLoading={isLoading} />
          </aside>

          <section className="space-y-4">
            <div className="public-filter-mobile">
              <details>
                <summary>Bo loc san pham</summary>
                <div className="p-3" data-testid="product-filters">
                  <ProductFilters onFilter={handleFilter} isLoading={isLoading} />
                </div>
              </details>
            </div>

            <div className="public-sortbar">
              <p className="text-sm text-slate-600">Tìm thấy {meta.total} san pham</p>
              <div className="flex items-center gap-2">
                <label htmlFor="public-sort-by" className="text-sm text-slate-600">Sap xep</label>
                <select
                  id="public-sort-by"
                  className="w-auto rounded border px-2 py-1 text-sm"
                  value={`${filterParams.sortBy || 'createdAt'}:${filterParams.sortOrder || 'desc'}`}
                  onChange={(event) => {
                    const [sortBy, sortOrder] = event.target.value.split(':');
                    setFilterParams((prev) => ({ ...prev, page: 1, sortBy: sortBy as 'name' | 'price' | 'createdAt', sortOrder: sortOrder as 'asc' | 'desc' }));
                  }}
                >
                  <option value="createdAt:desc">Moi nhat</option>
                  <option value="price:asc">Gia thap den cao</option>
                  <option value="price:desc">Gia cao den thap</option>
                  <option value="name:asc">Tên A-Z</option>
                </select>
              </div>
            </div>

            {isLoading && products.length === 0 ? (
              <div className="public-skeleton-grid" data-testid="public-product-loading">
                {Array.from({ length: 8 }).map((_, idx) => <div key={idx} className="public-skeleton-card" />)}
              </div>
            ) : products.length > 0 ? (
              <PublicProductGrid products={products} />
            ) : (
              <EmptyState
                title="Không tìm thấy sản phẩm"
                description="Không có kết quả phù hợp. Thử đổi từ khóa ngắn hơn, tên hoạt chất hoặc danh mục tương tự."
                action={(
                  <div data-testid="public-empty-search-result" className="flex flex-wrap items-center justify-center gap-2">
                    <span className="w-full text-center text-xs text-slate-500">Goi y tu khoa thay the:</span>
                    {POPULAR_KEYWORDS.map((item) => (
                      <Link key={item} to={`${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(item)}`}>
                        <AppButton variant="outline" size="sm">{item}</AppButton>
                      </Link>
                    ))}
                  </div>
                )}
              />
            )}

            {meta.total > 0 && (
              <AppCard noPadding className="public-catalog-pagination">
                <div data-testid="public-product-pagination">
              <AppPagination
                page={meta.page}
                total={meta.total}
                limit={meta.limit}
                totalPages={meta.totalPages}
                onPageChange={handlePageChange}
              />
                </div>
              </AppCard>
            )}
          </section>
        </div>
      )}
      {isAdminPage && (
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-6xl w-full max-h-[90vh] overflow-y-auto" data-testid={editingProduct ? 'product-edit-dialog' : 'product-create-dialog'}>
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? `Chinh sua san pham: ${editingProduct.name}` : 'Tao san pham moi'}
              </DialogTitle>
              <DialogDescription>
                Nhập đầy đủ thông tin sản phẩm, sau đó bấm Lưu để cập nhật dữ liệu.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4">
              <ProductForm
                initialData={editingProduct || undefined}
                onSubmit={handleFormSubmit}
                onCancel={() => {
                  setIsFormOpen(false);
                  setEditingProduct(null);
                }}
                isLoading={isFormSubmitting}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default ProductsPage;
