import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { cartApi } from '@services/commerce/commerce.api';
import { catalogService } from '@services/catalog/catalog.service';
import type { Product } from '@services/catalog/catalog.types';
import ProductImageList from './components/ProductImageList';
import ProductStatusBadge from './components/ProductStatusBadge';
import { formatCurrencyVnd } from '@utils/formatters';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [cartMessage, setCartMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const run = async () => {
      try {
        setIsLoading(true);
        const data = await catalogService.getProduct(id);
        setProduct(data);
      } catch {
        navigate(ROUTE_PATHS.PRODUCTS);
      } finally {
        setIsLoading(false);
      }
    };
    void run();
  }, [id, navigate]);

  if (isLoading || !product) {
    return (
      <div className="p-12 text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-600" />
        <p className="text-gray-500">Đang tải chi tiết sản phẩm...</p>
      </div>
    );
  }

  return (
    <div data-testid="public-product-detail-page" className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to={ROUTE_PATHS.PRODUCTS} className="rounded-xl border bg-white p-2 text-gray-500 shadow-sm hover:text-gray-900">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 data-testid="public-product-name" className="text-2xl font-bold text-gray-900">{product.name}</h1>
            <ProductStatusBadge status={product.status} />
          </div>
          <p className="text-sm text-gray-500">SKU: {product.sku}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-gray-500">Giá bán</p>
            <p data-testid="public-product-price" className="text-2xl font-bold text-blue-600">{formatCurrencyVnd(product.basePrice)}</p>
            <p className="mt-2 text-sm text-gray-600">{product.description || 'Chưa có mô tả sản phẩm.'}</p>
            <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-gray-700 sm:grid-cols-2">
              <div>Danh mục: {product.category?.name || '-'}</div>
              <div>Thương hiệu: {product.brand?.name || '-'}</div>
              <div>Dạng bào chế: {product.dosageForm || '-'}</div>
              <div>Hoạt chất: {product.activeIngredient || '-'}</div>
            </div>
          </div>
          <ProductImageList images={product.images || []} />
        </div>

        <div className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
          <label htmlFor="public-product-quantity-input" className="block text-sm font-medium text-gray-700">
            Số lượng
          </label>
          <input
            id="public-product-quantity-input"
            data-testid="public-product-quantity-input"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value || 1)))}
            className="w-full rounded-lg border px-3 py-2"
          />
          <button
            type="button"
            data-testid="public-add-to-cart-button"
            className="w-full rounded-lg bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700"
            onClick={async () => {
              try {
                await cartApi.addItem(product.id, quantity);
                setCartMessage('Đã thêm vào giỏ hàng');
              } catch {
                setCartMessage('Giỏ hàng chưa hỗ trợ trong demo');
              }
            }}
          >
            Thêm vào giỏ
          </button>
          {cartMessage && <p className="text-xs text-gray-600">{cartMessage}</p>}
          <p data-testid="public-store-availability" className="text-xs text-gray-600">
            Thông tin tồn kho theo cửa hàng chưa hỗ trợ trong demo.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
