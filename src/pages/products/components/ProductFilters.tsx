import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { catalogService } from '@services/catalog/catalog.service';
import { Category, Brand, QueryProductsParams } from '@services/catalog/catalog.types';
import { AppCard } from '@components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  buildFallbackPublicCategories,
  normalizePublicCategories,
} from '@utils/public-category';

interface ProductFiltersProps {
  onFilter: (params: QueryProductsParams) => void;
  isLoading?: boolean;
}

const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE', 'DRAFT', 'DISCONTINUED'] as const;
const ALL_VALUE = '__ALL__';

const normalizePriceInput = (value: string): string => value.replace(/[^\d]/g, '');
const formatPriceDisplay = (value: string): string => {
  const digits = normalizePriceInput(value);
  if (!digits) return '';
  return Number(digits).toLocaleString('vi-VN');
};
const parsePriceValue = (value: string): number | undefined => {
  const digits = normalizePriceInput(value);
  if (!digits) return undefined;
  return Number(digits);
};

const ProductFilters: React.FC<ProductFiltersProps> = ({ onFilter, isLoading }) => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdminPage = location.pathname.startsWith('/admin/');
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [search, setSearch] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [requiresPrescription, setRequiresPrescription] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [availability, setAvailability] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const isPublicPage = !isAdminPage;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs] = await Promise.all([
          isAdminPage
            ? catalogService.getCategories({ limit: 100 })
            : catalogService.getCategories({
                isActive: true,
                limit: 100,
              }),
          catalogService.getBrands(),
        ]);
        const publicCategories = normalizePublicCategories(cats);
        setCategories(
          isAdminPage
            ? cats
            : publicCategories.length > 0
              ? publicCategories
              : buildFallbackPublicCategories(),
        );
        setBrands(brs);
      } catch (err) {
        console.error('Failed to fetch filter data', err);
        if (!isAdminPage) {
          setCategories(buildFallbackPublicCategories());
        }
      }
    };
    void fetchData();
  }, [isAdminPage]);

  useEffect(() => {
    if (isAdminPage) return;
    setSearch(searchParams.get('q') || searchParams.get('useCase') || '');
    setCategoryId(searchParams.get('categoryId') || '');
    setBrandId(searchParams.get('brandId') || '');
    setMinPrice(formatPriceDisplay(searchParams.get('minPrice') || ''));
    setMaxPrice(formatPriceDisplay(searchParams.get('maxPrice') || ''));
    setAvailability(searchParams.get('availability') || '');
    setSortBy((searchParams.get('sortBy') as 'name' | 'price' | 'createdAt') || 'createdAt');
    setSortOrder((searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc');
    setRequiresPrescription(searchParams.get('requiresPrescription') === 'true');
  }, [isAdminPage, searchParams]);

  const buildParams = useCallback((): QueryProductsParams => {
    return {
      page: 1,
      search: search.trim() || undefined,
      sku: isAdminPage ? (sku.trim() || undefined) : undefined,
      useCase: !isAdminPage ? (search.trim() || undefined) : undefined,
      barcode: isAdminPage ? (barcode.trim() || undefined) : undefined,
      activeIngredient: isAdminPage ? (activeIngredient.trim() || undefined) : undefined,
      status: isAdminPage ? (status || undefined) : undefined,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      requiresPrescription: requiresPrescription || undefined,
      minPrice: parsePriceValue(minPrice),
      maxPrice: parsePriceValue(maxPrice),
      availability: availability ? (availability as 'in_stock' | 'out_of_stock' | 'consult') : undefined,
      sortBy,
      sortOrder,
    };
  }, [search, sku, barcode, activeIngredient, status, categoryId, brandId, requiresPrescription, isAdminPage, minPrice, maxPrice, availability, sortBy, sortOrder]);

  const handleApply = () => {
    const params = buildParams();
    if (!isAdminPage) {
      const next = new URLSearchParams();
      if (params.search) next.set('q', String(params.search));
      if (params.useCase) next.set('useCase', String(params.useCase));
      if (params.categoryId) next.set('categoryId', String(params.categoryId));
      if (params.brandId) next.set('brandId', String(params.brandId));
      if (params.minPrice !== undefined) next.set('minPrice', String(params.minPrice));
      if (params.maxPrice !== undefined) next.set('maxPrice', String(params.maxPrice));
      if (params.availability) next.set('availability', String(params.availability));
      if (params.sortBy) next.set('sortBy', String(params.sortBy));
      if (params.sortOrder) next.set('sortOrder', String(params.sortOrder));
      if (params.requiresPrescription) next.set('requiresPrescription', 'true');
      setSearchParams(next, { replace: true });
    }
    onFilter(params);
  };

  const handleReset = () => {
    setSearch('');
    setSku('');
    setBarcode('');
    setActiveIngredient('');
    setStatus('');
    setCategoryId('');
    setBrandId('');
    setRequiresPrescription(false);
    setMinPrice('');
    setMaxPrice('');
    setAvailability('');
    setSortBy('createdAt');
    setSortOrder('desc');
    if (!isAdminPage) {
      setSearchParams(new URLSearchParams(), { replace: true });
    }
    onFilter({ page: 1, sortBy: 'createdAt', sortOrder: 'desc' });
  };

  return (
    <AppCard noPadding>
      <div className="p-4">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">{t('products.filters.title')}</span>
        </div>

        <div className={isPublicPage ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
          <div className={isPublicPage ? 'relative' : 'relative sm:col-span-2 lg:col-span-1'}>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input data-testid={isAdminPage ? 'product-search-input' : 'public-product-search-input'} placeholder={t('products.filters.search')} value={search} onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '36px' }} className="pl-9" />
          </div>

          {isAdminPage && (
            <>
              <Input placeholder={t('products.filters.sku')} value={sku} onChange={(e) => setSku(e.target.value)} />
              <Input placeholder={t('products.filters.barcode')} value={barcode} onChange={(e) => setBarcode(e.target.value)} />
              <Input placeholder={t('products.filters.activeIngredient')} value={activeIngredient} onChange={(e) => setActiveIngredient(e.target.value)} />
            </>
          )}

          <div>
            <Select value={categoryId || ALL_VALUE} onValueChange={(val) => setCategoryId(val === ALL_VALUE ? '' : val)}>
              <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.allCategories')} /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{t('products.filters.allCategories')}</SelectItem>
                {categories.map((cat) => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={brandId || ALL_VALUE} onValueChange={(val) => setBrandId(val === ALL_VALUE ? '' : val)}>
              <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.allBrands')} /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{t('products.filters.allBrands')}</SelectItem>
                {brands.map((brand) => <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {!isAdminPage && (
            <>
              <Input
                type="text"
                inputMode="numeric"
                placeholder={t('products.filters.minPrice')}
                value={minPrice}
                onChange={(e) => setMinPrice(formatPriceDisplay(e.target.value))}
              />
              <Input
                type="text"
                inputMode="numeric"
                placeholder={t('products.filters.maxPrice')}
                value={maxPrice}
                onChange={(e) => setMaxPrice(formatPriceDisplay(e.target.value))}
              />
              <div>
                <Select value={availability || ALL_VALUE} onValueChange={(val) => setAvailability(val === ALL_VALUE ? '' : val)}>
                  <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.availability')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>{t('products.filters.allAvailabilities')}</SelectItem>
                    <SelectItem value="in_stock">{t('products.filters.availabilityInStock')}</SelectItem>
                    <SelectItem value="out_of_stock">{t('products.filters.availabilityOutOfStock')}</SelectItem>
                    <SelectItem value="consult">{t('products.filters.availabilityConsult')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select value={sortBy} onValueChange={(val) => setSortBy(val as 'name' | 'price' | 'createdAt')}>
                  <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.sortBy')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">{t('products.filters.sortNewest')}</SelectItem>
                    <SelectItem value="price">{t('products.filters.sortPrice')}</SelectItem>
                    <SelectItem value="name">{t('products.filters.sortName')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select value={sortOrder} onValueChange={(val) => setSortOrder(val as 'asc' | 'desc')}>
                  <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.sortOrder')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">{t('products.filters.sortDesc')}</SelectItem>
                    <SelectItem value="asc">{t('products.filters.sortAsc')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {isAdminPage && (
            <div>
              <Select value={status || ALL_VALUE} onValueChange={(val) => setStatus(val === ALL_VALUE ? '' : val)}>
                <SelectTrigger className="w-full"><SelectValue placeholder={t('products.filters.allStatuses')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>{t('products.filters.allStatuses')}</SelectItem>
                  {PRODUCT_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`products.status.${s}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className={isPublicPage ? 'mt-4 space-y-3 border-t border-border pt-4' : 'mt-4 flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center'}>
          <div className="flex items-start gap-2">
            <Checkbox id="products-filter-prescription" checked={requiresPrescription} onCheckedChange={(checked) => setRequiresPrescription(!!checked)} />
            <Label htmlFor="products-filter-prescription" className="cursor-pointer select-none text-sm leading-5">
              {t('products.prescription.required')}
            </Label>
          </div>

          <div className={isPublicPage ? 'grid grid-cols-2 gap-2' : 'flex items-center gap-2'}>
            <Button size="sm" onClick={handleReset} className="!bg-primary !text-white hover:!bg-primary-dark !border-none">
              <X size={14} />
              {t('products.filters.reset')}
            </Button>
            <Button size="sm" onClick={handleApply} disabled={isLoading} className="!bg-primary !text-white hover:!bg-primary-dark !border-none">{t('products.filters.apply')}</Button>
          </div>
        </div>
      </div>
    </AppCard>
  );
};

export default ProductFilters;
