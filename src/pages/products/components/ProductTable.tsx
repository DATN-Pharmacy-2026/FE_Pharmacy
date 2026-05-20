import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Edit, ShoppingCart, Trash2 } from 'lucide-react';
import { Product } from '@services/catalog/catalog.types';
import ProductStatusBadge from './ProductStatusBadge';
import ProductPrescriptionBadge from './ProductPrescriptionBadge';
import ProductAvailabilityBadge from './ProductAvailabilityBadge';
import { ROUTE_PATHS } from '@routes/route-paths';
import Can from '@components/auth/Can';
import { PERMISSIONS } from '@constants/permissions';
import { AppTable, AppTableColumn } from '@components/common';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, toAvailabilityLabel } from '@services/public/availability.service';

interface ProductTableProps {
  products: Product[];
  isLoading?: boolean;
}

const ProductTable: React.FC<ProductTableProps> = ({ products, isLoading }) => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin/');
  const toast = useToast();
  const { refreshCart } = useCartState();
  const { selectedBranchId } = usePublicSession();
  const handleAddToCart = async (product: Product) => {
    const branchStatus = selectedBranchId
      ? availabilityService.availabilityFor(product.id, selectedBranchId)
      : 'IN_STOCK';
    if (branchStatus === 'OUT_OF_STOCK') {
      toast.push('San pham dang het hang tai chi nhanh da chon.', 'error');
      return;
    }
    try {
      await cartApi.addItem(product.id, 1);
      await refreshCart();
      if (product.requiresPrescription) {
        toast.push('San pham can toa thuoc. Vui long cung cap toa khi checkout.', 'info');
      } else {
        toast.push('Da them san pham vao gio.', 'success');
      }
    } catch {
      toast.push('Khong the them vao gio hang.', 'error');
    }
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

  const adminColumns: AppTableColumn<Product>[] = [
    {
      id: 'sku',
      header: t('products.fields.sku'),
      cell: (item) => (
        <div>
          <div className="font-mono text-sm font-semibold text-foreground">{item.sku}</div>
          {item.barcode && (
            <div className="text-xs text-muted-foreground font-mono mt-0.5">{item.barcode}</div>
          )}
        </div>
      ),
    },
    {
      id: 'name',
      header: t('products.fields.name'),
      cell: (item) => (
        <div data-testid={isAdminPage ? 'product-card' : 'public-product-card'} className="min-w-[200px]">
          <div className="text-sm font-semibold text-foreground leading-snug">{item.name}</div>
          {item.category && (
            <div className="text-xs text-muted-foreground mt-0.5">{item.category.name}</div>
          )}
        </div>
      ),
    },
    {
      id: 'activeIngredient',
      header: t('products.fields.activeIngredient'),
      cell: (item) => (
        <div className="max-w-[200px]">
          {item.activeIngredient ? (
            <span className="text-xs text-primary/80 italic leading-snug line-clamp-2">
              {item.activeIngredient}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
    {
      id: 'dosageForm',
      header: t('products.fields.dosageForm'),
      cell: (item) => (
        <div>
          {item.dosageForm ? (
            <span className="text-sm text-foreground">{item.dosageForm}</span>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
          {item.strength && (
            <div className="text-xs text-muted-foreground mt-0.5">{item.strength}</div>
          )}
        </div>
      ),
    },
    {
      id: 'requiresPrescription',
      header: t('products.fields.requiresPrescription'),
      className: 'text-center',
      cell: (item) => (
        <div className="flex justify-center">
          <ProductPrescriptionBadge requiresPrescription={item.requiresPrescription} />
        </div>
      ),
    },
    {
      id: 'unit',
      header: t('products.fields.unit'),
      cell: (item) => (
        <span className="text-sm text-foreground">{item.unit}</span>
      ),
    },
    {
      id: 'basePrice',
      header: t('products.fields.basePrice'),
      cell: (item) => (
        <div>
          <div className="text-sm font-semibold text-foreground whitespace-nowrap">
            {formatPrice(item.basePrice)}
          </div>
          <div className="text-xs text-muted-foreground">/{item.unit}</div>
        </div>
      ),
    },
    {
      id: 'status',
      header: t('products.fields.status'),
      cell: (item) => <ProductStatusBadge status={item.status} />,
    },
    {
      id: 'availability',
      header: 'Ton kho',
      cell: (item) => (
        <ProductAvailabilityBadge
          status={item.status}
          requiresPrescription={item.requiresPrescription}
          labelOverride={
            !isAdminPage && selectedBranchId
              ? toAvailabilityLabel(availabilityService.availabilityFor(item.id, selectedBranchId))
              : undefined
          }
        />
      ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">{t('products.fields.actions')}</span>,
      className: 'text-right w-[120px]',
      cell: (item) => (
        <TooltipProvider>
          <div className="flex items-center justify-end gap-1">
            {/* View */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  data-testid="row-action-view"
                  aria-label={t('products.actions.view')}
                  title={t('products.actions.view')}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  id={`product-view-${item.id}`}
                >
                  <Link data-testid={isAdminPage ? undefined : 'public-product-detail-link'} to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                    <Eye size={16} />
                    <span className="sr-only">{t('products.actions.view')}</span>
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">{t('products.actions.view')}</TooltipContent>
            </Tooltip>

            {/* Edit */}
            <Can permissions={[PERMISSIONS.PRODUCT_UPDATE]}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    data-testid="product-edit-button"
                    aria-label={t('products.actions.edit')}
                    title={t('products.actions.edit')}
                    asChild
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400"
                    id={`product-edit-${item.id}`}
                  >
                    <Link to={ROUTE_PATHS.PRODUCT_EDIT.replace(':id', item.id)}>
                      <Edit size={16} />
                      <span className="sr-only">{t('products.actions.edit')}</span>
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('products.actions.edit')}</TooltipContent>
              </Tooltip>
            </Can>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  data-testid={isAdminPage ? 'add-to-cart-button' : 'public-add-to-cart-button'}
                  variant="ghost"
                  size="icon"
                  aria-label={t('products.actions.addToCart')}
                  title={t('products.actions.addToCart')}
                  className="h-8 w-8 text-muted-foreground hover:text-emerald-600"
                  onClick={() => handleAddToCart(item)}
                >
                  <ShoppingCart size={16} />
                  <span className="sr-only">{t('products.actions.addToCart')}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">{t('products.actions.addToCart')}</TooltipContent>
            </Tooltip>

            {/* Delete */}
            <Can permissions={[PERMISSIONS.PRODUCT_DELETE]}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    data-testid="product-delete-button"
                    aria-label={t('products.actions.delete')}
                    title={t('products.actions.delete')}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')}
                    id={`product-delete-${item.id}`}
                  >
                    <Trash2 size={16} />
                    <span className="sr-only">{t('products.actions.delete')}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('products.actions.delete')}</TooltipContent>
              </Tooltip>
            </Can>
          </div>
        </TooltipProvider>
      ),
    },
  ];

  const publicColumns = adminColumns.filter((column) => !['sku'].includes(String(column.id)));
  const columns = isAdminPage ? adminColumns : publicColumns;

  return (
    <div className="glass-card overflow-x-auto rounded-2xl">
      <AppTable<Product>
        columns={columns}
        data={products}
        rowKey={(item) => item.id}
        rowTestId={(item) => `product-row-${item.id}`}
        tableTestId="product-table"
        loading={isLoading}
        emptyTitle={t('products.table.empty')}
        emptyDescription=""
      />
    </div>
  );
};

export default ProductTable;

