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
import { AppIconButton, AppTable, AppTableColumn, RowActions } from '@components/common';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService } from '@services/public/availability.service';
import { getProductImageUrl } from '@services/catalog/catalog.utils';

interface ProductTableProps {
  products: Product[];
  isLoading?: boolean;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
}

const ProductTable: React.FC<ProductTableProps> = ({ products, isLoading, onEdit, onDelete }) => {
  const { t } = useTranslation('catalog');
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin/');
  const toast = useToast();
  const { setCartFromResponse } = useCartState();
  const { selectedBranchId } = usePublicSession();

  const handleAddToCart = async (product: Product) => {
    const branchStatus = selectedBranchId
      ? (await availabilityService.availabilityFor(product.id, selectedBranchId)).status
      : 'IN_STOCK';
    if (branchStatus === 'OUT_OF_STOCK') {
      toast.push('Sản phẩm dang het hang tai chi nhanh da chon.', 'error');
      return;
    }
    try {
      const updatedCart = await cartApi.addItem(product.id, 1);
      setCartFromResponse(updatedCart);
      if (product.requiresPrescription) {
        toast.push('Sản phẩm cần toa thuốc. Vui lòng cung cấp toa khi checkout.', 'info');
      } else {
        toast.push('Đã thêm sản phẩm vào giỏ.', 'success');
      }
    } catch {
      toast.push('Không thể thêm vào giỏ hàng.', 'error');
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
          <div className='font-mono text-sm font-semibold text-foreground'>{item.sku}</div>
          {item.barcode && <div className='text-xs text-muted-foreground font-mono mt-0.5'>{item.barcode}</div>}
        </div>
      ),
    },
    {
      id: 'name',
      header: t('products.fields.name'),
      cell: (item) => {
        const imageUrl = getProductImageUrl(item);
        return (
          <div data-testid={isAdminPage ? 'product-card' : 'public-product-card'} className='min-w-[200px] flex items-center gap-3'>
            <div className="flex-shrink-0 w-10 h-10 rounded-lg overflow-hidden border border-border bg-muted flex items-center justify-center">
              {imageUrl ? (
                <img src={imageUrl} alt={item.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] text-muted-foreground">No img</span>
              )}
            </div>
            <div>
              <div className='text-sm font-semibold text-foreground leading-snug'>{item.name}</div>
              {item.category && <div className='text-xs text-muted-foreground mt-0.5'>{item.category.name}</div>}
            </div>
          </div>
        );
      },
    },
    {
      id: 'activeIngredient',
      header: t('products.fields.activeIngredient'),
      cell: (item) => (
        <div className='max-w-[200px]'>
          {item.activeIngredient ? (
            <span className='text-xs text-primary/80 italic leading-snug line-clamp-2'>{item.activeIngredient}</span>
          ) : (
            <span className='text-xs text-muted-foreground'>—</span>
          )}
        </div>
      ),
    },
    {
      id: 'dosageForm',
      header: t('products.fields.dosageForm'),
      cell: (item) => (
        <div>
          {item.dosageForm ? <span className='text-sm text-foreground'>{item.dosageForm}</span> : <span className='text-sm text-muted-foreground'>—</span>}
          {item.strength && <div className='text-xs text-muted-foreground mt-0.5'>{item.strength}</div>}
        </div>
      ),
    },
    {
      id: 'requiresPrescription',
      header: t('products.fields.requiresPrescription'),
      className: 'text-center',
      cell: (item) => (
        <div className='flex justify-center'>
          <ProductPrescriptionBadge requiresPrescription={item.requiresPrescription} />
        </div>
      ),
    },
    {
      id: 'unit',
      header: t('products.fields.unit'),
      cell: (item) => <span className='text-sm text-foreground'>{item.unit}</span>,
    },
    {
      id: 'basePrice',
      header: t('products.fields.basePrice'),
      cell: (item) => (
        <div>
          <div className='text-sm font-semibold text-foreground whitespace-nowrap'>{formatPrice(item.basePrice)}</div>
          <div className='text-xs text-muted-foreground'>/{item.unit}</div>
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
      header: 'Tồn kho',
      cell: (item) => (
        <ProductAvailabilityBadge
          status={item.status}
          requiresPrescription={item.requiresPrescription}
          labelOverride={
            !isAdminPage && selectedBranchId
              ? 'Kiểm tra tại chi tiết sản phẩm'
              : undefined
          }
        />
      ),
    },
    {
      id: 'actions',
      header: <span className='sr-only'>{t('products.fields.actions')}</span>,
      className: 'text-right w-[120px]',
      cell: (item) => (
        <RowActions className='items-center'>
          <Link data-testid={isAdminPage ? undefined : 'public-product-detail-link'} to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
            <AppIconButton
              data-testid='row-action-view'
              aria-label={t('products.actions.view')}
              title={t('products.actions.view')}
              variant='view'
              icon={<Eye size={16} />}
              id={`product-view-${item.id}`}
            />
          </Link>

          <Can permissions={[PERMISSIONS.PRODUCT_UPDATE]}>
            <AppIconButton
              data-testid='product-edit-button'
              aria-label={t('products.actions.edit')}
              title={t('products.actions.edit')}
              variant='edit'
              icon={<Edit size={16} />}
              onClick={() => onEdit?.(item)}
              id={`product-edit-${item.id}`}
            />
          </Can>

          {!isAdminPage && (
            <AppIconButton
              data-testid='public-add-to-cart-button'
              aria-label={t('products.actions.addToCart')}
              title={t('products.actions.addToCart')}
              variant='success'
              icon={<ShoppingCart size={16} />}
              onClick={() => handleAddToCart(item)}
            />
          )}

          <Can permissions={[PERMISSIONS.PRODUCT_DELETE]}>
            <AppIconButton
              data-testid='product-delete-button'
              aria-label={t('products.actions.delete')}
              title={t('products.actions.delete')}
              variant='delete'
              icon={<Trash2 size={16} />}
              onClick={() => onDelete?.(item)}
              id={`product-delete-${item.id}`}
            />
          </Can>
        </RowActions>
      ),
    },
  ];

  const publicColumns = adminColumns.filter((column) => !['sku'].includes(String(column.id)));
  const columns = isAdminPage ? adminColumns : publicColumns;

  return (
    <div className='glass-card overflow-x-auto rounded-2xl'>
      <AppTable<Product>
        columns={columns}
        data={products}
        rowKey={(item) => item.id}
        rowTestId={(item) => `product-row-${item.id}`}
        tableTestId='product-table'
        loading={isLoading}
        emptyTitle={t('products.table.empty')}
        emptyDescription=''
      />
    </div>
  );
};

export default ProductTable;
