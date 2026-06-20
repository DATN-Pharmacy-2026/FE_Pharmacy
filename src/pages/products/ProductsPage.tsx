import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Modal } from 'antd';
import { ExclamationCircleFilled } from '@ant-design/icons';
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
import { ProductActivationStockError, productManagementService } from '@services/catalog/product-management.service';
import { useBranchContext } from '@hooks/useBranchContext';

const DEFAULT_LIMIT = 10;
const PUBLIC_DEFAULT_STATUS = 'ACTIVE';
const PUBLIC_VISIBLE_PRODUCT_STATUS = 'ACTIVE';

const ProductsPage: React.FC = () => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAdminPage = location.pathname.startsWith('/admin/');
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();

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
      if (editingProduct) {
        await productManagementService.update(editingProduct.id, data);
        toast.push(t('products.messages.updateSuccess'), 'success');
      } else {
        await productManagementService.create(data);
        toast.push(t('products.messages.createSuccess'), 'success');
      }
      setIsFormOpen(false);
      setEditingProduct(null);
      handleRefresh();
    } catch (error: any) {
      const status = error?.response?.status;
      if (error instanceof ProductActivationStockError) {
        const shouldNavigate = window.confirm(
          'Sản phẩm chưa có tồn kho khả dụng. Bạn có muốn mở Phiếu nhập kho ngay bây giờ không?',
        );
        if (shouldNavigate) {
          const params = new URLSearchParams({
            openCreate: 'true',
            productId: error.productId,
          });
          if (error.productName) params.set('productName', error.productName);
          if (error.sku) params.set('sku', error.sku);
          if (selectedBranchId) params.set('branchId', selectedBranchId);
          if (selectedWarehouseId) params.set('warehouseId', selectedWarehouseId);
          navigate(`${ROUTE_PATHS.ADMIN_GOODS_RECEIPTS}?${params.toString()}`);
          setIsFormOpen(false);
          setEditingProduct(null);
        } else {
          toast.push(error.message, 'error');
        }
      } else if (status === 403) {
        toast.push(t('products.messages.permissionError'), 'error');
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
      const visibleItems = isAdminPage
        ? data.items
        : data.items.filter((item) => item.status === PUBLIC_VISIBLE_PRODUCT_STATUS);
      setProducts(visibleItems);
      setMeta(
        isAdminPage
          ? data.meta
          : {
              ...data.meta,
              total: visibleItems.length,
              totalPages: Math.max(1, Math.ceil(visibleItems.length / data.meta.limit)),
            },
      );
    } catch (err) {
      console.error('Failed to fetch products', err);
      setError(err instanceof Error ? err.message : 'Failed to load products.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdminPage]);

  useEffect(() => {
    fetchProducts(filterParams);
  }, [fetchProducts, filterParams]);

  useEffect(() => {
    const q = searchParams.get('q');
    const useCase = searchParams.get('useCase');
    const categoryId = searchParams.get('categoryId');
    const brandId = searchParams.get('brandId');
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
        categoryId: categoryId || undefined,
        brandId: brandId || undefined,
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

  const handleDeleteProduct = (product: Product) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      icon: <ExclamationCircleFilled />,
      content: t('products.messages.confirmDelete', { defaultValue: `Bạn có chắc chắn muốn xóa sản phẩm ${product.name} không?` }),
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      centered: true,
      onOk: async () => {
        try {
          await catalogService.deleteProduct(product.id);
          toast.push(t('products.messages.deleteSuccess', { defaultValue: 'Xóa sản phẩm thành công' }), 'success');
          handleRefresh();
        } catch (error: any) {
          toast.push(getErrorMessage(error), 'error');
        }
      },
    });
  };

  const queryKeyword = searchParams.get('q')?.trim() || searchParams.get('useCase')?.trim() || '';
  const isSearchMode = !isAdminPage && queryKeyword.length > 0;
  useSeo(
    isSearchMode ? t('products.seo.searchTitle', { keyword: queryKeyword }) : t('products.seo.defaultTitle'),
    isSearchMode ? t('products.seo.searchDesc', { keyword: queryKeyword }) : t('products.seo.defaultDesc'),
  );

  return (
    <div data-testid={isAdminPage ? 'admin-products-page' : 'public-product-list-page'} className={isAdminPage ? 'space-y-5' : 'public-catalog-page'}>
      {/* Page Header */}
      <AppPageHeader
        title={isSearchMode ? t('products.seo.searchResult', { keyword: queryKeyword }) : t('products.title')}
        description={isSearchMode ? t('products.seo.searchHint') : t('products.description')}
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
                onDelete={handleDeleteProduct}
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
              title={t('products.errors.notFoundTitle')}
              description={t('products.errors.notFoundDescAdmin')}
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
                <summary>{t('products.filters.mobileToggle')}</summary>
                <div className="p-3" data-testid="product-filters">
                  <ProductFilters onFilter={handleFilter} isLoading={isLoading} />
                </div>
              </details>
            </div>

            <div className="public-sortbar">
              <p className="text-sm text-slate-600">{t('products.toolbar.foundCount', { count: meta.total })}</p>
              <div className="flex items-center gap-2">
                <label htmlFor="public-sort-by" className="text-sm text-slate-600">{t('products.filters.sortByLabel')}</label>
                <select
                  id="public-sort-by"
                  className="w-auto rounded border px-2 py-1 text-sm"
                  value={`${filterParams.sortBy || 'createdAt'}:${filterParams.sortOrder || 'desc'}`}
                  onChange={(event) => {
                    const [sortBy, sortOrder] = event.target.value.split(':');
                    setFilterParams((prev) => ({ ...prev, page: 1, sortBy: sortBy as 'name' | 'price' | 'createdAt', sortOrder: sortOrder as 'asc' | 'desc' }));
                  }}
                >
                  <option value="createdAt:desc">{t('products.filters.sortNewest')}</option>
                  <option value="price:asc">{t('products.filters.sortPriceAsc')}</option>
                  <option value="price:desc">{t('products.filters.sortPriceDesc')}</option>
                  <option value="name:asc">{t('products.filters.sortNameAsc')}</option>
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
                title={t('products.errors.notFoundTitle')}
                description={t('products.errors.notFoundDescPublic')}
                action={(
                  <div data-testid="public-empty-search-result" className="flex flex-wrap items-center justify-center gap-2">
                    <span className="w-full text-center text-xs text-slate-500">{t('products.errors.suggestionsLabel')}</span>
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
                {editingProduct ? t('products.editPage.title', { name: editingProduct.name }) : t('products.createPage.title')}
              </DialogTitle>
              <DialogDescription>
                {editingProduct ? t('products.editPage.dialogDescription') : t('products.createPage.dialogDescription')}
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
