import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Heart, Minus, Plus, ShieldCheck, Truck, ShoppingCart } from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { cartApi } from '@services/commerce/commerce.api';
import { catalogService } from '@services/catalog/catalog.service';
import type { Product } from '@services/catalog/catalog.types';
import ProductImageList from './components/ProductImageList';
import { formatCurrencyVnd } from '@utils/formatters';
import { getProductImageUrl } from '@services/catalog/catalog.utils';
import { useCartState } from '@stores/cart.store';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService } from '@services/public/availability.service';
import { getStockExceededMessage, getStockStatusDisplay } from '@services/public/inventory-ux.service';
import type { Branch } from '@services/operation/operation.types';
import { wishlistService } from '@services/public/wishlist.service';
import { reviewService, type PublicReview } from '@services/public/review.service';
import { useSeo } from '@hooks/useSeo';
import { AppButton } from '@components/common';
import { useToast } from '@stores/toast.store';
import ProductCard from '../../components/public/ProductCard';

const DETAIL_TABS = ['Mô tả sản phẩm', 'Công dụng', 'Cách dùng', 'Lưu ý', 'Bảo quản'];

const detailStyles = {
  page: {
    width: '100%',
    maxWidth: 1120,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  hero: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.04fr)',
    gap: 24,
    alignItems: 'start',
    width: '100%',
    borderRadius: 14,
    background: '#fff',
    padding: 18,
  },
  galleryPanel: {
    minWidth: 0,
  },
  benefits: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 10,
    marginTop: 18,
    color: '#475569',
    fontSize: 12,
  },
  summaryCard: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  metaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    fontSize: 14,
  },
  title: {
    margin: 0,
    color: '#061333',
    fontSize: 24,
    fontWeight: 800,
    lineHeight: 1.4,
  },
  priceRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: 8,
  },
  price: {
    color: '#1254e8',
    fontSize: 30,
    fontWeight: 900,
  },
  oldPrice: {
    color: '#64748b',
    fontSize: 20,
    textDecoration: 'line-through',
  },
  actionGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  infoLayout: {
    display: 'grid',
    gridTemplateColumns: '180px minmax(0, 1fr)',
    gap: 12,
    width: '100%',
  },
  relatedRow: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(140px, 1fr)',
    gap: 14,
    overflowX: 'auto',
  },
} satisfies Record<string, React.CSSProperties>;

function getShortDescription(product: Product): string {
  return product.description || product.indication || 'Thông tin sản phẩm đang được cập nhật.';
}

function getRelatedBadge(index: number): string {
  const badges = ['🇩🇪 Đức', '🇺🇸 Hoa Kỳ', '🇯🇵 Nhật Bản', '🇫🇷 Pháp', '🇻🇳 Việt Nam'];
  return badges[index % badges.length];
}

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCartFromResponse } = useCartState();
  const toast = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [relatedItems, setRelatedItems] = useState<Product[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [availability, setAvailability] = useState<{
    status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
    availableQty: number;
    available: boolean;
  } | null>(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);
  const [inWishlist, setInWishlist] = useState(false);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const { selectedRegion, selectedBranchId, setSelectedBranchId } = usePublicSession();

  useSeo(
    product ? `${product.name} | PharmPlus` : 'Chi tiết sản phẩm | PharmPlus',
    product?.description || 'Thông tin chi tiết thuốc và sản phẩm chăm sóc sức khỏe.',
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    const run = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        const data = await catalogService.getProduct(id);
        if (!active) return;
        if (data.status !== 'ACTIVE') {
          navigate(ROUTE_PATHS.PRODUCTS, { replace: true });
          return;
        }
        setProduct(data);
        setInWishlist(wishlistService.has(data.id));
        setReviews(reviewService.list(data.id));
      } catch {
        if (!active) return;
        setProduct(null);
        setRelatedItems([]);
        setAvailability(null);
        setLoadError('Không thể tải chi tiết sản phẩm. Vui lòng thử lại.');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [id, navigate, retryKey]);

  useEffect(() => {
    if (!product) return;
    const run = async () => {
      try {
        const related = await catalogService.getProducts({
          page: 1,
          limit: 8,
          categoryId: product.categoryId,
          status: 'ACTIVE',
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
        setRelatedItems(related.items.filter((item) => item.id !== product.id).slice(0, 6));
      } catch {
        setRelatedItems([]);
      }
    };
    void run();
  }, [product]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const branchItems = await availabilityService.listBranches(selectedRegion || 'all');
        if (!active) return;
        setBranches(branchItems);
        if (!selectedBranchId && branchItems.length > 0) {
          setSelectedBranchId(branchItems[0].id);
        }
      } catch {
        if (active) setBranches([]);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [selectedRegion, setSelectedBranchId]);

  useEffect(() => {
    if (!product || !selectedBranchId) {
      setAvailability(null);
      setStockError(null);
      return;
    }
    let active = true;
    const run = async () => {
      try {
        setIsCheckingAvailability(true);
        const result = await availabilityService.availabilityFor(
          product.id,
          selectedBranchId,
          quantity,
        );
        if (active) setAvailability(result);
      } catch {
        if (active) setAvailability(null);
      } finally {
        if (active) setIsCheckingAvailability(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [product, selectedBranchId, quantity]);

  useEffect(() => {
    if (!availability) {
      setStockError(null);
      return;
    }

    if (quantity > availability.availableQty) {
      setStockError(getStockExceededMessage(availability.availableQty));
      return;
    }

    setStockError(null);
  }, [availability, quantity]);

  const ratingSummary = useMemo(() => (product ? reviewService.summary(product.id) : { avg: 0, count: 0 }), [product, reviews]);

  if (isLoading || !product) {
    if (loadError) {
      return (
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 p-12 text-center">
          <p className="text-sm text-slate-600">{loadError}</p>
          <div className="flex items-center gap-3">
            <AppButton type="button" variant="outline" onClick={() => setRetryKey((prev) => prev + 1)}>
              Thử lại
            </AppButton>
            <Link to={ROUTE_PATHS.PRODUCTS} className="text-sm font-semibold text-[#0B5FFF]">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="p-12 text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-600" />
        <p className="text-gray-500">Đang tải chi tiết sản phẩm...</p>
      </div>
    );
  }

  const oldPrice = Math.round(Number(product.basePrice || 0) * 1.17);
  const shortDescription = getShortDescription(product);
  const stockDisplay = availability ? getStockStatusDisplay(availability.availableQty) : null;
  const disableIncrease = isCheckingAvailability || !availability || quantity >= availability.availableQty;

  const handleAddToCart = async () => {
    if (!selectedBranchId) {
      toast.push('Vui lòng chọn chi nhánh trước khi mua.', 'error');
      return;
    }
    if (!availability?.available) {
      toast.push(stockError || 'Sản phẩm không đủ tồn kho tại chi nhánh đã chọn.', 'error');
      return;
    }
    try {
      setIsCartBusy(true);
      const updatedCart = await cartApi.addItem(product.id, quantity);
      setCartFromResponse(updatedCart);
      const message = product.requiresPrescription ? 'Đã thêm vào giỏ hàng. Sản phẩm cần toa thuốc khi đặt hàng.' : 'Đã thêm vào giỏ hàng.';
      setCartMessage(message);
      toast.push(message, 'success');
    } catch {
      const message = 'Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại.';
      setCartMessage(message);
      toast.push(message, 'error');
    } finally {
      setIsCartBusy(false);
    }
  };

  const handleBuyNow = async () => {
    if (!selectedBranchId) {
      toast.push('Vui lòng chọn chi nhánh trước khi mua.', 'error');
      return;
    }
    if (!availability?.available) {
      toast.push(stockError || 'Sản phẩm không đủ tồn kho tại chi nhánh đã chọn.', 'error');
      return;
    }
    try {
      setIsCartBusy(true);
      const updatedCart = await cartApi.addItem(product.id, quantity);
      setCartFromResponse(updatedCart);
      toast.push('Đã thêm vào giỏ hàng. Đang chuyển sang thanh toán.', 'success');
      navigate(ROUTE_PATHS.CHECKOUT);
    } catch {
      const message = 'Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại.';
      setCartMessage(message);
      toast.push(message, 'error');
    } finally {
      setIsCartBusy(false);
    }
  };

  const handleAddRelatedToCart = async (item: Product) => {
    try {
      setIsCartBusy(true);
      const updatedCart = await cartApi.addItem(item.id, 1);
      setCartFromResponse(updatedCart);
      const message = `Đã thêm ${item.name} vào giỏ hàng.`;
      setCartMessage(message);
      toast.push(message, 'success');
    } catch {
      const message = 'Không thể thêm sản phẩm vào giỏ hàng. Vui lòng thử lại.';
      setCartMessage(message);
      toast.push(message, 'error');
    } finally {
      setIsCartBusy(false);
    }
  };

  const handleSubmitReview = () => {
    if (!reviewContent.trim()) return;
    reviewService.add({
      productId: product.id,
      userName: 'Khách hàng',
      rating,
      content: reviewContent.trim(),
    });
    setReviewContent('');
    setReviews(reviewService.list(product.id));
  };

  return (
    <div data-testid="public-product-detail-page" className="public-product-detail" style={detailStyles.page}>


      <section className="public-product-hero" style={detailStyles.hero}>
        <div className="public-product-gallery-panel" style={detailStyles.galleryPanel}>
          <Link to={ROUTE_PATHS.PRODUCTS} className="public-product-back">
            <ChevronLeft size={18} />
            Quay lại danh sách
          </Link>
          <ProductImageList images={product.images || []} fallbackImageUrl={getProductImageUrl(product)} />
          <div className="public-product-benefits" style={detailStyles.benefits}>
            <span><ShieldCheck size={18} /> Đổi trả trong 30 ngày</span>
            <span><Truck size={18} /> Miễn phí vận chuyển</span>
            <span><CheckCircle2 size={18} /> Hàng chính hãng</span>
          </div>
        </div>

        <div className="public-product-summary-card" style={detailStyles.summaryCard}>
          <div className="public-product-meta-row" style={detailStyles.metaRow}>
            <span className="public-product-origin">🇩🇪 Đức</span>
            <span>Thương hiệu: <strong>{product.brand?.name || 'PharmPlus'}</strong></span>
          </div>
          <h1 data-testid="public-product-name" className="public-product-title" style={detailStyles.title}>{product.name}</h1>
          <p data-testid="public-rating-display" className="public-product-rating">
            {product.sku} · ★ {ratingSummary.avg}/5 · {ratingSummary.count} đánh giá
          </p>

          <div className="public-product-price-row" style={detailStyles.priceRow}>
            <p data-testid="public-product-price" className="public-product-price" style={detailStyles.price}>{formatCurrencyVnd(product.basePrice)} / {product.unit}</p>
            <p className="public-product-old-price" style={detailStyles.oldPrice}>{formatCurrencyVnd(oldPrice)}</p>
            <span className="public-product-discount">-15%</span>
          </div>

          <div className="public-product-option-block">
            <span>Chọn đơn vị tính</span>
            <AppButton type="button" variant="outline" size="sm" className="public-product-unit-pill rounded-full font-bold">
              {product.unit}
            </AppButton>
          </div>

          <div className="public-product-qty-row">
            <span>Chọn số lượng</span>
            <div className="public-product-qty-control">
            <AppButton type="button" variant="ghost" size="icon" onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}><Minus size={14} /></AppButton>
              <input
                id="public-product-quantity-input"
                data-testid="public-product-quantity-input"
                value={quantity}
                onChange={(event) => setQuantity(Math.max(1, Number(event.target.value || 1)))}
                type="number"
                min={1}
              />
              <AppButton type="button" variant="ghost" size="icon" disabled={disableIncrease} onClick={() => setQuantity((prev) => prev + 1)}><Plus size={14} /></AppButton>
            </div>
          </div>

          {stockError && <p className="text-sm font-semibold text-[#DC2626]">{stockError}</p>}

          <div className="public-product-actions" style={detailStyles.actionGrid}>
            <AppButton type="button" data-testid="public-add-to-cart-button" size="lg" className="flex w-full items-center justify-center gap-2 rounded-full font-bold !bg-[#0B5FFF] !text-white shadow-sm hover:!bg-[#0847C4] hover:shadow-md" onClick={handleAddToCart} loading={isCartBusy} disabled={isCartBusy || isCheckingAvailability || !availability?.available}>
              <ShoppingCart size={20} />
              <span>Thêm vào giỏ</span>
            </AppButton>
            <AppButton type="button" variant="secondary" size="lg" className="w-full rounded-full font-bold">
              Tìm nhà thuốc
            </AppButton>
          </div>

          <div className="public-product-promo">
            <strong>Khuyến mại được áp dụng</strong>
            <p>Giảm ngay 15% áp dụng đến 30/06.</p>
          </div>

          <p className="public-product-description">{shortDescription}</p>
          <dl className="public-product-specs">
            <div><dt>Tên chính hãng</dt><dd>{product.name}</dd></div>
            <div><dt>Số đăng ký</dt><dd>{product.registrationNumber || 'Đang cập nhật'}</dd></div>
            <div><dt>Thành phần</dt><dd>{product.activeIngredient || 'Đang cập nhật'}</dd></div>
            <div><dt>Dạng bào chế</dt><dd>{product.dosageForm || 'Đang cập nhật'}</dd></div>
          </dl>

          <AppButton
            type="button"
            data-testid="public-add-to-wishlist-button"
            variant="ghost"
            className="public-product-wishlist w-fit px-0"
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
            <Heart size={16} fill={inWishlist ? 'currentColor' : 'none'} />
            {inWishlist ? 'Đã thêm yêu thích' : 'Thêm vào yêu thích'}
          </AppButton>

          {cartMessage && <p className="public-product-message">{cartMessage}</p>}
          {product.requiresPrescription && <p className="public-prescription-warning">Sản phẩm cần toa thuốc khi đặt hàng.</p>}
        </div>
      </section>

      <section className="public-product-info-layout" style={detailStyles.infoLayout}>
        <aside className="public-product-tabs">
          {DETAIL_TABS.map((tab, index) => (
            <a key={tab} href={`#detail-section-${index}`} className={index === 0 ? 'active' : ''}>{tab}</a>
          ))}
        </aside>

        <article className="public-product-content-card">
          <section id="detail-section-0">
            <h2>Mô tả sản phẩm</h2>
            <p><strong>Xuất xứ từ Đức:</strong> Sản phẩm được phân phối bởi {product.brand?.name || 'PharmPlus'}, đảm bảo tiêu chuẩn chất lượng nghiêm ngặt.</p>
            <p>{shortDescription}</p>
          </section>
          <div className="public-product-wide-banner">
            <span>{product.name}</span>
          </div>
          <section id="detail-section-1">
            <h2>Công dụng</h2>
            <p>{product.indication || product.description || 'Hỗ trợ chăm sóc sức khỏe theo hướng dẫn của dược sĩ hoặc nhân viên y tế.'}</p>
          </section>
          <section id="detail-section-2">
            <h2>Cách dùng</h2>
            <p>Sử dụng theo hướng dẫn trên bao bì hoặc theo chỉ định của chuyên gia y tế. Không tự ý tăng liều khi chưa được tư vấn.</p>
          </section>
          <section id="detail-section-3">
            <h2>Lưu ý</h2>
            <p>Thực phẩm bảo vệ sức khỏe không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.</p>
          </section>
          <section id="detail-section-4">
            <h2>Bảo quản</h2>
            <p>Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp và để xa tầm tay trẻ em.</p>
          </section>

          <div className="public-pharmacist-card">
            <div className="public-pharmacist-avatar">DS</div>
            <div>
              <div className="public-pharmacist-head">
                <strong>Dược sĩ PharmPlus</strong>
                <span><CheckCircle2 size={15} /> Đã kiểm duyệt nội dung</span>
              </div>
              <p>Tốt nghiệp Đại học Dược Hà Nội, có kinh nghiệm tư vấn sử dụng thuốc và sản phẩm chăm sóc sức khỏe an toàn.</p>
              <AppButton type="button" variant="link" className="px-0">Xem thêm thông tin</AppButton>
            </div>
          </div>
        </article>
      </section>

      <section data-testid="public-related-products" className="mx-auto mt-12 w-full max-w-[1200px] px-4 md:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-[20px] font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
            Sản phẩm liên quan
          </h2>
          <Link
            to={ROUTE_PATHS.PRODUCTS}
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-[#0B5FFF] transition hover:text-[#0847C4]"
          >
            Xem tất cả
            <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {relatedItems.map((item, index) => (
            <ProductCard
              key={item.id}
              product={item}
              onAddToCart={() => void handleAddRelatedToCart(item)}
              adding={isCartBusy}
              badge={<span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm flex items-center gap-1"><span className="text-[8px]">●</span> {getRelatedBadge(index)}</span>}
            />
          ))}
          {!relatedItems.length && <p className="col-span-full text-center text-sm text-slate-500">Chưa có sản phẩm liên quan.</p>}
        </div>
      </section>

      <section data-testid="public-product-review-section" className="public-review-card">
        <h2>Đánh giá sản phẩm</h2>
        <div className="public-review-form">
          <select data-testid="public-review-rating-input" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
            <option value={5}>5 sao</option>
            <option value={4}>4 sao</option>
            <option value={3}>3 sao</option>
            <option value={2}>2 sao</option>
            <option value={1}>1 sao</option>
          </select>
          <input
            data-testid="public-review-content-input"
            placeholder="Viết nhận xét của bạn"
            value={reviewContent}
            onChange={(event) => setReviewContent(event.target.value)}
          />
          <AppButton data-testid="public-review-submit-button" type="button" onClick={handleSubmitReview}>Gửi đánh giá</AppButton>
        </div>
        <div className="public-review-list">
          {reviews.length === 0 && <p>Chưa có đánh giá nào.</p>}
          {reviews.map((item) => (
            <div key={item.id} data-testid="public-review-item" className="public-review-item">
              <strong>{item.userName} · {item.rating}/5</strong>
              <p>{item.content}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="public-product-availability">
        <select
          data-testid="public-product-branch-selector"
          value={selectedBranchId}
          onChange={(event) => setSelectedBranchId(event.target.value)}
        >
          <option value="">Chọn chi nhánh để kiểm tra tồn kho</option>
          {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </select>
        <p data-testid="public-store-availability">
          {!selectedBranchId
            ? ''
            : isCheckingAvailability
              ? 'Đang kiểm tra tồn kho...'
              : availability
                ? stockDisplay?.text || 'Không thể tải tồn kho.'
                : 'Không thể tải tồn kho.'}
        </p>
        {selectedBranchId && (
          <p data-testid="public-branch-availability">
            {stockError
              ? stockError
              : availability?.available
                ? `Có thể đặt mua tối đa ${availability.availableQty} sản phẩm tại chi nhánh này.`
                : 'Không đủ hàng để đặt mua.'}
          </p>
        )}
      </div>

      <div className="public-mobile-sticky-cta lg:hidden">
        <p>{formatCurrencyVnd(product.basePrice)}</p>
        <AppButton type="button" data-testid="public-add-to-cart-button-mobile" className="flex flex-1 items-center justify-center gap-2 rounded-full font-bold !bg-[#0B5FFF] !text-white" onClick={handleAddToCart} loading={isCartBusy} disabled={isCartBusy || isCheckingAvailability || !availability?.available}>
          <ShoppingCart size={18} />
          <span>Thêm vào giỏ</span>
        </AppButton>
        <AppButton type="button" variant="secondary" onClick={handleBuyNow} loading={isCartBusy} disabled={isCartBusy || isCheckingAvailability || !availability?.available}>Mua ngay</AppButton>
      </div>
    </div>
  );
};

export default ProductDetailPage;
