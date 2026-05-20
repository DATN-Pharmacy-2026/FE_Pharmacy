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
import { useCartState } from '@stores/cart.store';
import ProductAvailabilityBadge from './components/ProductAvailabilityBadge';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, toAvailabilityLabel } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { wishlistService } from '@services/public/wishlist.service';
import { reviewService, type PublicReview } from '@services/public/review.service';
import { useSeo } from '@hooks/useSeo';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { refreshCart } = useCartState();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [relatedItems, setRelatedItems] = useState<Product[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [inWishlist, setInWishlist] = useState(false);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const { selectedRegion, selectedBranchId, setSelectedBranchId } = usePublicSession();
  useSeo(
    product ? `${product.name} | PharmPlus` : 'Chi tiet san pham | PharmPlus',
    product?.description || 'Thong tin chi tiet thuoc va san pham.',
  );

  useEffect(() => {
    if (!id) return;
    const run = async () => {
      try {
        setIsLoading(true);
        const data = await catalogService.getProduct(id);
        setProduct(data);
        setInWishlist(wishlistService.has(data.id));
        setReviews(reviewService.list(data.id));
        const related = await catalogService.getProducts({
          page: 1,
          limit: 5,
          categoryId: data.categoryId,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
        setRelatedItems(related.items.filter((item) => item.id !== data.id).slice(0, 4));
        const branchItems = await availabilityService.listBranches(selectedRegion || 'all');
        setBranches(branchItems);
        if (!selectedBranchId && branchItems.length > 0) {
          setSelectedBranchId(branchItems[0].id);
        }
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
        <p className="text-gray-500">Dang tai chi tiet san pham...</p>
      </div>
    );
  }
  const ratingSummary = reviewService.summary(product.id);
  const handleAddToCart = async () => {
    if (selectedBranchId && availabilityService.availabilityFor(product.id, selectedBranchId) === 'OUT_OF_STOCK') {
      setCartMessage('San pham dang het hang tai chi nhanh da chon');
      return;
    }
    try {
      await cartApi.addItem(product.id, quantity);
      await refreshCart();
      setCartMessage(product.requiresPrescription ? 'Da them vao gio hang. San pham can toa thuoc khi dat hang.' : 'Da them vao gio hang');
    } catch {
      setCartMessage('Gio hang chua ho tro trong demo');
    }
  };

  return (
    <div data-testid="public-product-detail-page" className="public-product-detail">
      <div className="public-product-breadcrumb">Trang chu / San pham / Chi tiet</div>

      <div className="flex items-center gap-3">
        <Link to={ROUTE_PATHS.PRODUCTS} className="glass-card rounded-xl p-2 text-gray-500 hover:text-gray-900">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 data-testid="public-product-name" className="text-2xl font-bold text-gray-900">{product.name}</h1>
            <ProductStatusBadge status={product.status} />
            <ProductAvailabilityBadge
              status={product.status}
              requiresPrescription={product.requiresPrescription}
              labelOverride={selectedBranchId ? toAvailabilityLabel(availabilityService.availabilityFor(product.id, selectedBranchId)) : undefined}
            />
          </div>
          <p className="text-sm text-gray-500">SKU: {product.sku}</p>
          <p data-testid="public-rating-display" className="text-sm text-amber-600">Danh gia: {ratingSummary.avg}/5 ({ratingSummary.count})</p>
        </div>
      </div>

      <div className="public-product-layout">
        <div className="space-y-4">
          <div className="public-product-info-card">
            <div className="public-product-price-block">
              <p className="text-xs uppercase tracking-wide text-gray-500">Gia ban</p>
              <p data-testid="public-product-price" className="text-2xl font-bold text-blue-600">{formatCurrencyVnd(product.basePrice)}</p>
            </div>
            <p className="mt-3 text-sm text-gray-600">{product.description || 'Chua co mo ta san pham.'}</p>
            <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-gray-700 sm:grid-cols-2">
              <div>Danh muc: {product.category?.name || '-'}</div>
              <div>Thuong hieu: {product.brand?.name || '-'}</div>
              <div>Dang bao che: {product.dosageForm || '-'}</div>
              <div>Hoat chat: {product.activeIngredient || '-'}</div>
            </div>
          </div>
          <ProductImageList images={product.images || []} />
          <section className="public-product-section-card">
            <h2 className="text-lg font-semibold">Thong tin su dung</h2>
            <div className="mt-2 space-y-2 text-sm text-slate-700">
              <p><strong>Thanh phan:</strong> {product.activeIngredient || 'Dang cap nhat'}</p>
              <p><strong>Cong dung:</strong> {product.description || 'Dang cap nhat'}</p>
              <p><strong>Doi tuong su dung:</strong> Theo huong dan duoc si/nhan vien y te.</p>
              <p><strong>Luu y:</strong> Doc ky huong dan truoc khi dung, tranh tu y tang lieu.</p>
            </div>
          </section>
        </div>

        <div className="public-product-buybox space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            Tu van duoc si 24/7 cho thuoc can luu y va thuoc ke don.
          </div>
          <label htmlFor="public-product-quantity-input" className="block text-sm font-medium text-gray-700">
            So luong
          </label>
          <input
            id="public-product-quantity-input"
            data-testid="public-product-quantity-input"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value || 1)))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          />
          <div className="public-buy-actions">
            <button
              type="button"
              data-testid="public-add-to-cart-button"
              className="brand-btn w-full rounded-lg px-3 py-2 font-medium"
              onClick={handleAddToCart}
            >
              Them vao gio
            </button>
            <Link to={ROUTE_PATHS.CHECKOUT} className="public-buy-now-btn text-center">Mua ngay</Link>
            <button
              type="button"
              data-testid="public-add-to-wishlist-button"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:border-sky-300"
              onClick={() => {
                if (inWishlist) {
                  wishlistService.remove(product.id);
                  setInWishlist(false);
                } else {
                  wishlistService.add(product.id);
                  setInWishlist(true);
                }
              }}
            >
              {inWishlist ? 'Bo yeu thich' : 'Them vao yeu thich'}
            </button>
          </div>
          {cartMessage && <p className="text-xs text-gray-600">{cartMessage}</p>}
          <p data-testid="public-store-availability" className="text-xs text-gray-600">
            Ton kho cho user chi hien thi theo trang thai con hang/het hang.
          </p>
          <div className="space-y-2">
            <select
              data-testid="public-product-branch-selector"
              className="w-full rounded border px-2 py-1 text-sm"
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
            >
              <option value="">Chon chi nhanh de kiem tra ton kho</option>
              {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
            {selectedBranchId && (
              <p data-testid="public-branch-availability" className="text-xs text-slate-600">
                Tinh trang tai chi nhanh: {toAvailabilityLabel(availabilityService.availabilityFor(product.id, selectedBranchId))}
              </p>
            )}
            {!!branches.length && (
              <p data-testid="public-nearest-stock-branch" className="text-xs text-sky-700">
                Gan ban con hang: {availabilityService.nearestBranchWithStock(product.id, branches, selectedRegion)?.name || 'Khong tim thay'}
              </p>
            )}
          </div>
          {product.requiresPrescription && (
            <p className="public-prescription-warning">
              Thuoc ke don: vui long tai toa thuoc trong buoc dat hang neu duoc yeu cau.
            </p>
          )}
        </div>
      </div>

      <section data-testid="public-related-products" className="space-y-3">
        <h2 className="text-lg font-semibold">San pham lien quan</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedItems.map((item) => (
            <Link key={item.id} to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)} className="glass-card lift-card rounded-xl p-3">
              <p className="font-medium">{item.name}</p>
              <p className="mt-1 text-sm text-slate-500">{formatCurrencyVnd(item.basePrice)}</p>
            </Link>
          ))}
          {!relatedItems.length && <p className="text-sm text-slate-500">Chua co san pham lien quan.</p>}
        </div>
      </section>

      <section data-testid="public-product-review-section" className="glass-card space-y-3 rounded-xl p-4">
        <h2 className="text-lg font-semibold">Danh gia san pham</h2>
        <div className="grid gap-2 sm:grid-cols-4">
          <select data-testid="public-review-rating-input" className="rounded border px-2 py-1 text-sm" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            <option value={5}>5 sao</option>
            <option value={4}>4 sao</option>
            <option value={3}>3 sao</option>
            <option value={2}>2 sao</option>
            <option value={1}>1 sao</option>
          </select>
          <input
            data-testid="public-review-content-input"
            className="rounded border px-2 py-1 text-sm sm:col-span-2"
            placeholder="Viet nhan xet cua ban"
            value={reviewContent}
            onChange={(e) => setReviewContent(e.target.value)}
          />
          <button
            data-testid="public-review-submit-button"
            className="rounded bg-sky-600 px-3 py-1 text-sm text-white"
            onClick={() => {
              if (!reviewContent.trim()) return;
              reviewService.add({
                productId: product.id,
                userName: 'Khach hang',
                rating,
                content: reviewContent.trim(),
              });
              setReviewContent('');
              setReviews(reviewService.list(product.id));
            }}
          >
            Gui danh gia
          </button>
        </div>
        <div className="space-y-2">
          {reviews.length === 0 && <p className="text-sm text-slate-500">Chua co danh gia nao.</p>}
          {reviews.map((item) => (
            <div key={item.id} data-testid="public-review-item" className="rounded border p-2">
              <p className="text-sm font-medium">{item.userName} • {item.rating}/5</p>
              <p className="text-sm text-slate-600">{item.content}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="public-mobile-sticky-cta lg:hidden">
        <div className="public-inline justify-between">
          <p className="text-sm font-semibold text-sky-800">{formatCurrencyVnd(product.basePrice)}</p>
          <div className="public-inline">
            <button type="button" data-testid="public-add-to-cart-button-mobile" className="brand-btn rounded px-3 py-2 text-sm font-semibold" onClick={handleAddToCart}>
              Them gio
            </button>
            <Link to={ROUTE_PATHS.CHECKOUT} className="public-buy-now-btn rounded px-3 py-2 text-sm">
              Mua ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
