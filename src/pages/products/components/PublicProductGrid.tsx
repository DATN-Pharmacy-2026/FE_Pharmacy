import React from 'react';
import { Link } from 'react-router-dom';
import { Product } from '@services/catalog/catalog.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';

interface PublicProductGridProps {
  products: Product[];
}

const PublicProductGrid: React.FC<PublicProductGridProps> = ({ products }) => {
  const toast = useToast();
  const { setCartFromResponse } = useCartState();
  const visibleProducts = products.filter((item) => item.status === 'ACTIVE');

  const onAddToCart = async (product: Product) => {
    if (product.status !== 'ACTIVE') {
      toast.push('Sản phẩm hiện chưa mở bán.', 'error');
      return;
    }

    try {
      const updatedCart = await cartApi.addItem(product.id, 1);
      setCartFromResponse(updatedCart);
      toast.push('Đã thêm sản phẩm vào giỏ.', 'success');
    } catch (error) {
      toast.push(getErrorMessage(error), 'error');
    }
  };

  return (
    <div className="public-product-grid" data-testid="public-product-grid">
      {visibleProducts.map((item) => {
        const isAvailableForSale = item.status === 'ACTIVE';

        return (
        <article key={item.id} className="product-card" data-testid="public-product-card">
          {!!item.requiresPrescription && (
            <span className="product-card__badge product-card__badge--prescription">Thuoc ke don</span>
          )}
          <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
            {item.images?.[0]?.url ? (
              <img className="product-card__image" src={item.images[0].url} alt={item.images[0].alt || item.name} loading="lazy" />
            ) : (
              <div className="product-card__image" />
            )}
          </Link>
          <div className="product-card__content">
            <Link data-testid="public-product-detail-link" to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)} className="product-card__title">
              {item.name}
            </Link>
            <p className="product-card__unit">Don vi: {item.unit}</p>
            <div className="product-card__price-row">
              <p className="product-card__price">{formatCurrencyVnd(item.basePrice)}</p>
            </div>
            <p className={`product-card__stock ${!isAvailableForSale ? 'product-card__stock--out' : ''}`}>
              {isAvailableForSale ? 'Còn hàng' : 'Chưa mở bán'}
            </p>
            <div className="product-card__actions">
              <button
                type="button"
                className="product-card__add-btn"
                data-testid="public-add-to-cart-button"
                disabled={!isAvailableForSale}
                onClick={() => onAddToCart(item)}
              >
                {isAvailableForSale ? 'Thêm vào giỏ' : 'Không thể mua'}
              </button>
            </div>
          </div>
        </article>
        );
      })}
    </div>
  );
};

export default PublicProductGrid;
