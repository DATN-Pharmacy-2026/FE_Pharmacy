import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Package } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { catalogService } from '@services/catalog/catalog.service';
import { Product, PaginationMeta, QueryProductsParams } from '@services/catalog/catalog.types';
import { AppPageHeader, AppCard, AppPagination, ErrorState, LoadingState } from '@components/common';
import ProductTable from './components/ProductTable';
import ProductFilters from './components/ProductFilters';
import ProductListToolbar from './components/ProductListToolbar';

const DEFAULT_LIMIT = 10;

const ProductsPage: React.FC = () => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin/');

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [filterParams, setFilterParams] = useState<QueryProductsParams>({ page: 1, limit: DEFAULT_LIMIT });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const handleFilter = (params: QueryProductsParams) => {
    const next = { ...params, page: 1, limit: DEFAULT_LIMIT };
    setFilterParams(next);
  };

  const handlePageChange = (page: number) => {
    const next = { ...filterParams, page };
    setFilterParams(next);
  };

  const handleRefresh = () => {
    fetchProducts(filterParams);
  };

  return (
    <div data-testid={isAdminPage ? 'admin-products-page' : 'public-product-list-page'} className="space-y-5">
      {/* Page Header */}
      <AppPageHeader
        title={t('products.title')}
        description={t('products.description')}
        actions={
          <ProductListToolbar
            totalCount={meta.total}
            isLoading={isLoading}
            onRefresh={handleRefresh}
          />
        }
      />

      {/* Filters */}
      <div data-testid="product-filters">
        <ProductFilters onFilter={handleFilter} isLoading={isLoading} />
      </div>

      {/* Error State */}
      {error && !isLoading && (
        <ErrorState
          title="Failed to load products"
          message={error}
          retry={handleRefresh}
        />
      )}

      {/* Loading State (full-page, only when no products yet) */}
      {isLoading && products.length === 0 && (
        <AppCard noPadding>
          <LoadingState variant="table" className="p-6" />
        </AppCard>
      )}

      {/* Product Table */}
      {(!isLoading || products.length > 0) && !error && (
        <>
          <ProductTable products={products} isLoading={isLoading} />

          {/* Pagination */}
          {meta.total > 0 && (
            <AppCard noPadding>
              <div data-testid={isAdminPage ? undefined : 'public-product-pagination'}>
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
        </>
      )}
    </div>
  );
};

export default ProductsPage;

