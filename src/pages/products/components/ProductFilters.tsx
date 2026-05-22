import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { catalogService } from '@services/catalog/catalog.service';
import { Category, Brand, QueryProductsParams } from '@services/catalog/catalog.types';
import { AppCard } from '@components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

interface ProductFiltersProps {
  onFilter: (params: QueryProductsParams) => void;
  isLoading?: boolean;
}

const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE', 'DRAFT', 'DISCONTINUED'] as const;

const ALL_VALUE = '__ALL__';

const ProductFilters: React.FC<ProductFiltersProps> = ({ onFilter, isLoading }) => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, brs] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getBrands(),
        ]);
        setCategories(cats);
        setBrands(brs);
      } catch (err) {
        console.error('Failed to fetch filter data', err);
      }
    };
    fetchData();
  }, []);

  const buildParams = useCallback((): QueryProductsParams => {
    return {
      page: 1,
      search: search.trim() || undefined,
      sku: sku.trim() || undefined,
      barcode: barcode.trim() || undefined,
      activeIngredient: activeIngredient.trim() || undefined,
      status: status || undefined,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      requiresPrescription: requiresPrescription || undefined,
    };
  }, [search, sku, barcode, activeIngredient, status, categoryId, brandId, requiresPrescription]);

  const handleApply = () => {
    onFilter(buildParams());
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
    onFilter({ page: 1 });
  };

  return (
    <AppCard noPadding>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal size={16} className="text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">
            {t('products.filters.title')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <Input
              id="products-filter-search"
              data-testid={isAdminPage ? 'product-search-input' : 'public-product-search-input'}
              placeholder={t('products.filters.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* SKU */}
          <div>
            <Input
              id="products-filter-sku"
              placeholder={t('products.filters.sku')}
              value={sku}
              onChange={(e) => setSku(e.target.value)}
            />
          </div>

          {/* Barcode */}
          <div>
            <Input
              id="products-filter-barcode"
              placeholder={t('products.filters.barcode')}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
          </div>

          {/* Active Ingredient */}
          <div>
            <Input
              id="products-filter-activeIngredient"
              placeholder={t('products.filters.activeIngredient')}
              value={activeIngredient}
              onChange={(e) => setActiveIngredient(e.target.value)}
            />
          </div>

          {/* Status */}
          <div>
            <Select
              value={status || ALL_VALUE}
              onValueChange={(val) => setStatus(val === ALL_VALUE ? '' : val)}
            >
              <SelectTrigger id="products-filter-status">
                <SelectValue placeholder={t('products.filters.allStatuses')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{t('products.filters.allStatuses')}</SelectItem>
                {PRODUCT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`products.status.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Category */}
          {categories.length > 0 && (
            <div>
              <Select
                value={categoryId || ALL_VALUE}
                onValueChange={(val) => setCategoryId(val === ALL_VALUE ? '' : val)}
              >
                <SelectTrigger id="products-filter-category">
                  <SelectValue placeholder={t('products.filters.allCategories')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>{t('products.filters.allCategories')}</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Brand */}
          {brands.length > 0 && (
            <div>
              <Select
                value={brandId || ALL_VALUE}
                onValueChange={(val) => setBrandId(val === ALL_VALUE ? '' : val)}
              >
                <SelectTrigger id="products-filter-brand">
                  <SelectValue placeholder={t('products.filters.allBrands')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>{t('products.filters.allBrands')}</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Bottom row: prescription toggle + action buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <Checkbox
              id="products-filter-prescription"
              checked={requiresPrescription}
              onCheckedChange={(checked) => setRequiresPrescription(!!checked)}
            />
            <Label htmlFor="products-filter-prescription" className="text-sm cursor-pointer select-none">
              {t('products.filters.requiresPrescription')}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Button
              id="products-filter-reset-btn"
              variant="ghost"
              size="sm"
              onClick={handleReset}
            >
              <X size={14} />
              {t('products.filters.reset')}
            </Button>
            <Button
              id="products-filter-apply-btn"
              size="sm"
              onClick={handleApply}
              disabled={isLoading}
            >
              {t('products.filters.apply')}
            </Button>
          </div>
        </div>
      </div>
    </AppCard>
  );
};

export default ProductFilters;

