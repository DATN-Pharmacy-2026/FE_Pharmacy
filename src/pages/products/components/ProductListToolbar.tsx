import React from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import Can from '@components/auth/Can';
import { PERMISSIONS } from '@constants/permissions';
import { ROUTE_PATHS } from '@routes/route-paths';
import { Loader2 } from 'lucide-react';

interface ProductListToolbarProps {
  totalCount?: number;
  isLoading?: boolean;
  onRefresh: () => void;
  onAddClick?: () => void;
}

const ProductListToolbar: React.FC<ProductListToolbarProps> = ({
  totalCount,
  isLoading,
  onRefresh,
  onAddClick,
}) => {
  const { t } = useTranslation('catalog');
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin/');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Total count */}
      {totalCount !== undefined && (
        <p className="text-sm text-muted-foreground">
          {t('products.toolbar.total', { count: totalCount })}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 ml-auto">
        {/* Refresh button */}
        <Button
          id="products-refresh-btn"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          {t('products.actions.refresh')}
        </Button>

        {/* Create Product — requires product.create permission */}
        {isAdminPage && (
          <Can permissions={[PERMISSIONS.PRODUCT_CREATE]}>
            <Button
              data-testid="product-create-button"
              id="products-create-btn"
              size="sm"
              onClick={onAddClick}
            >
              <Plus size={15} />
              {t('products.actions.create')}
            </Button>
          </Can>
        )}
      </div>
    </div>
  );
};

export default ProductListToolbar;

