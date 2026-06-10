import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Baby,
  Brain,
  Candy,
  Droplet,
  HeartPulse,
  Milk,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trophy,
  VenetianMask,
} from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useSeo } from '@hooks/useSeo';
import { catalogService } from '@services/catalog/catalog.service';
import type { Brand, Category, Product } from '@services/catalog/catalog.types';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';
import { formatCurrencyVnd } from '@utils/formatters';
import PublicActionButton from '@components/public/PublicActionButton';

const concernGroups = [
  { key: 'thanKinhNao', products: 55, icon: Brain },
  { key: 'vitaminKhoangChat', products: 80, icon: Pill },
  { key: 'sinhLyNoiTietTo', products: 41, icon: Droplet },
  { key: 'timMachHuyetAp', products: 22, icon: HeartPulse },
  { key: 'mienDichDeKhang', products: 53, icon: ShieldCheck },
  { key: 'tieuHoa', products: 71, icon: Candy },
  { key: 'giaiPhapLanDa', products: 66, icon: Sparkles },
  { key: 'chamSocDaMat', products: 159, icon: VenetianMask },
  { key: 'hoTroLamDep', products: 18, icon: Baby },
  { key: 'hoTroTinhDuc', products: 41, icon: HeartPulse },
  { key: 'sua', products: 44, icon: Milk },
  { key: 'dungCuTheoDoi', products: 93, icon: Stethoscope },
];

const bestSellingDecor = [
  { originKey: 'jpNhatBan', discount: 25, packKey: 'hop60Vien' },
  { originKey: 'deDuc', discount: 10, packKey: 'tuyp20Vien' },
  { originKey: 'vnVietNam', discount: 20, packKey: 'hop30Vien' },
  { originKey: 'auUc', discount: 20, packKey: 'hop60Vien' },
  { originKey: 'krHanQuoc', discount: 20, packKey: 'hop10Chai120ml' },
  { originKey: 'ukAnh', discount: 20, packKey: 'hop15ml' },
];

const heroSlides = [
  { key: 'vitamin-mien-dich', image: '/images/hero/Olymstore 00799 (1).jpg', alt: 'Vitamin tang cuong mien dich' },
  { key: 'top10-vitamin-cho-be', image: '/images/hero/download.png', alt: 'Top 10 vitamin tong hop cho be' },
  { key: 'd3k2-xuong-chac-khoe', image: '/images/hero/Olymstore 00799 (1).jpg', alt: 'Bo sung vitamin D3K2 giup xuong be chac khoe' },
];

const PublicHomePage: React.FC = () => {
  const toast = useToast();
  const { t } = useTranslation(['public', 'common']);
  const { setCartFromResponse } = useCartState();
  const addingProductIds = useRef(new Set<string>());
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [bestSelling, setBestSelling] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  useSeo(t('publicHome.seoTitle', { defaultValue: 'Nhà thuốc trực tuyến | PharmPlus' }), t('publicHome.seoDescription', { defaultValue: 'Tìm kiếm thuốc, kiểm tra chi nhánh gần bạn và đặt mua nhanh.' }));

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setLoadError(false);
        const [categoryRes, brandRes, productRes] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getBrands(),
          catalogService.getProducts({ page: 1, limit: 8, status: 'ACTIVE', sortBy: 'createdAt', sortOrder: 'desc' }),
        ]);
        setCategories(categoryRes.filter((item) => item.isActive !== false).slice(0, 6));
        setBrands(brandRes.filter((item) => item.isActive !== false).slice(0, 6));
        setBestSelling(productRes.items.slice(0, 4));
      } catch {
        setCategories([]);
        setBrands([]);
        setBestSelling([]);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const visibleCategories = useMemo(() => categories, [categories]);
  const visibleBrands = useMemo(() => brands, [brands]);

  const onAddToCart = async (product: Product) => {
    if (addingProductIds.current.has(product.id)) return;

    try {
      addingProductIds.current.add(product.id);
      setAddingId(product.id);
      const updatedCart = await cartApi.addItem(product.id, 1);
      setCartFromResponse(updatedCart);
      toast.push(t('publicHome.messages.addCartSuccess', { defaultValue: 'Đã thêm sản phẩm vào giỏ.' }), 'success');
    } catch (error) {
      const apiMessage = error instanceof AxiosError ? error.response?.data?.message : null;
      const detail = Array.isArray(apiMessage) ? apiMessage[0] : apiMessage;
      toast.push(detail ? t('publicHome.messages.addCartFailedWithReason', { defaultValue: 'Không thể thêm vào giỏ: {{reason}}', reason: String(detail) }) : t('publicHome.messages.addCartFailed', { defaultValue: 'Không thể thêm vào giỏ hàng.' }), 'error');
    } finally {
      addingProductIds.current.delete(product.id);
      setAddingId(null);
    }
  };

  return (
    <div data-testid="public-home-page" className="public-home">
      <section data-testid="home-banner" className="public-hero public-section">
        <div className="public-hero-carousel">
          <img
            src={heroSlides[heroIndex].image}
            alt={heroSlides[heroIndex].alt}
            className="public-hero-carousel-image"
            loading="eager"
            onError={(event) => {
              event.currentTarget.src = '/logo.png';
            }}
          />
          <div className="public-hero-dots" aria-label="hero-pagination">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.key}
                type="button"
                className={`public-hero-dot${index === heroIndex ? ' is-active' : ''}`}
                onClick={() => setHeroIndex(index)}
                aria-label={t('publicHome.hero.switchBanner', { defaultValue: 'Chuyển đến banner {{index}}', index: index + 1 })}
              />
            ))}
          </div>
        </div>
        <div className="public-hero-shortcuts">
          <Link to={ROUTE_PATHS.PRODUCTS} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.buyMedicine', { defaultValue: 'Cần mua thuốc' })}</Link>
          <Link to={ROUTE_PATHS.STORES} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.consultPharmacist', { defaultValue: 'Tư vấn với Dược sĩ' })}</Link>
          <Link to={ROUTE_PATHS.MY_ACCOUNT} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.myOrders', { defaultValue: 'Đơn của tôi' })}</Link>
          <Link to={ROUTE_PATHS.STORES} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.findStore', { defaultValue: 'Tìm nhà thuốc' })}</Link>
          <Link to={ROUTE_PATHS.PRODUCTS} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.vaccine', { defaultValue: 'Tiêm Vắc xin' })}</Link>
          <Link to={ROUTE_PATHS.PRODUCTS} className="public-hero-shortcut">{t('publicHome.hero.shortcuts.verifyDrug', { defaultValue: 'Tra thuốc chính hãng' })}</Link>
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>{t('publicHome.sections.quickCategories', { defaultValue: 'Danh mục nhanh' })}</h2>
        </div>
        <div className="public-grid-3">
          {visibleCategories.map((item) => (
            <Link
              key={item.id}
              data-testid="home-featured-categories"
              to={`${ROUTE_PATHS.PRODUCTS}?categoryId=${encodeURIComponent(item.id)}`}
              className="public-shortcut-card"
            >
              <h3 className="text-base">{item.name}</h3>
              <p className="mt-1 text-sm">{t('publicHome.card.quickCategoryDesc', { defaultValue: 'Sản phẩm chính hãng, tư vấn dùng thuốc đúng cách.' })}</p>
            </Link>
          ))}
          {!loading && visibleCategories.length === 0 && (
            <article className="public-shortcut-card">
              <h3 className="text-base">{loadError ? t('publicHome.states.categoryLoadFail', { defaultValue: 'Không tải được danh mục' }) : t('publicHome.states.categoryEmpty', { defaultValue: 'Chưa có danh mục' })}</h3>
              <p className="mt-1 text-sm">{t('publicHome.states.tryLater', { defaultValue: 'Vui lòng thử lại sau.' })}</p>
            </article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-promo-banner">
          <h2>{t('publicHome.sections.monthPromoTitle', { defaultValue: 'Khuyến mãi sức khỏe tháng này' })}</h2>
          <p className="mt-1">{t('publicHome.sections.monthPromoDesc', { defaultValue: 'Giảm đến 30% cho nhóm vitamin và sản phẩm chăm sóc gia đình.' })}</p>
          <Link to={ROUTE_PATHS.PROMOTIONS} className="mt-3 inline-block text-sm font-semibold">{t('publicHome.actions.viewNow', { defaultValue: 'Xem ngay' })}</Link>
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>{t('publicHome.sections.featuredProducts', { defaultValue: 'Sản phẩm nổi bật' })}</h2>
        </div>
        <div className="public-grid-4">
          {bestSelling.map((item) => (
            <article key={`${item.id}-featured`} data-testid="home-promotion-products" className="public-product-card">
              <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                <p className="public-product-card-title">{item.name}</p>
              </Link>
              <p className="mt-2 public-product-card-price">{item.basePrice ? formatCurrencyVnd(item.basePrice) : 'Liên hệ'}</p>
              <p className="mt-1 public-product-card-meta">{item.activeIngredient || t('publicHome.card.featuredFallbackMeta', { defaultValue: 'Sản phẩm nổi bật tu nha thuoc' })}</p>
              <PublicActionButton
                data-testid="home-featured-add-to-cart"
                className="mt-3"
                onClick={() => void onAddToCart(item)}
                loading={addingId === item.id}
                loadingLabel={t('publicHome.actions.adding', { defaultValue: 'Đang thêm...' })}
              >
                {t('actions.addToCart', { defaultValue: 'Thêm vào giỏ' })}
              </PublicActionButton>
            </article>
          ))}
          {!loading && bestSelling.length === 0 && (
            <article className="public-product-card">
              <p className="public-product-card-title">{loadError ? t('publicHome.states.productLoadFail', { defaultValue: 'Không tải được sản phẩm' }) : t('publicHome.states.productEmpty', { defaultValue: 'Chưa có sản phẩm' })}</p>
              <p className="mt-1 public-product-card-meta">{t('publicHome.states.tryLater', { defaultValue: 'Vui lòng thử lại sau.' })}</p>
            </article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2 className="public-concern-group-heading">
            <Trophy size={20} aria-hidden="true" />
            {t('publicHome.sections.concernGroups', { defaultValue: 'Nhóm vấn đề sức khỏe' })}
          </h2>
        </div>
        <div className="public-concern-group-grid">
          {concernGroups.map((item) => {
            const ConcernIcon = item.icon;
            return (
            <Link
              key={item.key}
              data-testid="home-needs-suggestions"
              className="public-concern-group-card"
              to={`${ROUTE_PATHS.PRODUCTS}?useCase=${encodeURIComponent(t(`publicHome.concerns.${item.key}`, { defaultValue: item.key }))}`}
            >
              <span className="public-concern-group-icon" aria-hidden="true">
                <ConcernIcon size={24} strokeWidth={2.2} />
              </span>
              <h3 className="public-concern-group-title">{t(`publicHome.concerns.${item.key}`, { defaultValue: item.key })}</h3>
              <p className="public-concern-group-count">{t('publicHome.labels.productCount', { defaultValue: '{{count}} sản phẩm', count: item.products })}</p>
            </Link>
            );
          })}
        </div>
      </section>

      <section className="public-section">
        <div className="public-best-selling-wrap">
          <h2 className="public-best-selling-title">{t('publicHome.sections.bestSelling', { defaultValue: 'Sản phẩm bán chạy' })}</h2>
          <div className="public-best-selling-grid">
            {bestSelling.map((item, index) => {
              const decor = bestSellingDecor[index % bestSellingDecor.length];
              const oldPrice = item.basePrice ? Math.round(item.basePrice * (1 + decor.discount / 100)) : 0;
              return (
                <article key={`${item.id}-best`} data-testid="home-best-selling-products" className="public-best-selling-card">
                  <div className="public-best-selling-origin">{t(`publicHome.bestSelling.origin.${decor.originKey}`, { defaultValue: decor.originKey })}</div>
                  <div className="public-best-selling-discount">-{decor.discount}%</div>
                  <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)} className="public-best-selling-image-link">
                    {item.images?.[0]?.url ? (
                      <img src={item.images[0].url} alt={item.images[0].alt || item.name} loading="lazy" className="public-best-selling-image" />
                    ) : (
                      <img src="/images/hero/product-fallback.svg" alt="Sản phẩm minh hoa" loading="lazy" className="public-best-selling-image public-best-selling-image--placeholder" />
                    )}
                  </Link>
                  <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                    <p className="public-best-selling-name">{item.name}</p>
                  </Link>
                  <p className="public-best-selling-price">{item.basePrice ? `${formatCurrencyVnd(item.basePrice)} / ${item.unit}` : 'Liên hệ'}</p>
                  {item.basePrice ? <p className="public-best-selling-old-price">{formatCurrencyVnd(oldPrice)}</p> : null}
                  <p className="public-best-selling-pack">{t(`publicHome.bestSelling.pack.${decor.packKey}`, { defaultValue: decor.packKey })}</p>
                  <PublicActionButton
                    data-testid="home-best-selling-add-to-cart"
                    className="mt-3"
                    onClick={() => void onAddToCart(item)}
                    loading={addingId === item.id}
                    loadingLabel={t('publicHome.actions.adding', { defaultValue: 'Đang thêm...' })}
                  >
                    {t('common:actions.addToCart', { defaultValue: 'Thêm vào giỏ' })}
                  </PublicActionButton>
                </article>
              );
            })}
            {!loading && bestSelling.length === 0 && (
              <article className="public-best-selling-card">
                <p className="public-best-selling-name">{loadError ? t('publicHome.states.bestSellingLoadFail', { defaultValue: 'Không tải được sản phẩm bán chạy' }) : t('publicHome.states.bestSellingEmpty', { defaultValue: 'Chưa có sản phẩm bán chạy' })}</p>
                <p className="public-best-selling-pack">{t('publicHome.states.tryLater', { defaultValue: 'Vui lòng thử lại sau.' })}</p>
              </article>
            )}
          </div>
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>{t('publicHome.sections.brands', { defaultValue: 'Thương hiệu dược phẩm' })}</h2>
        </div>
        <div className="public-grid-3">
          {visibleBrands.map((item) => (
            <Link key={item.id} className="public-brand-item" to={`${ROUTE_PATHS.PRODUCTS}?brandId=${encodeURIComponent(item.id)}`}>
              {item.name}
            </Link>
          ))}
          {!loading && visibleBrands.length === 0 && (
            <article className="public-brand-item">{loadError ? t('publicHome.states.brandLoadFail', { defaultValue: 'Không tải được thương hiệu' }) : t('publicHome.states.brandEmpty', { defaultValue: 'Chưa có thương hiệu' })}</article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-branch-finder">
          <h2>{t('publicHome.sections.findNearestStore', { defaultValue: 'Tìm chi nhánh gần bạn' })}</h2>
          <p className="mt-1">{t('publicHome.sections.findNearestStoreDesc', { defaultValue: 'Kiểm tra chi nhánh còn hàng và chọn nhận tại nhà thuốc theo khu vực.' })}</p>
          <div className="mt-4 public-inline">
            <Link to={ROUTE_PATHS.STORES} className="brand-btn rounded px-4 py-2 text-sm font-semibold">{t('publicHome.actions.findStore', { defaultValue: 'Tìm chi nhánh' })}</Link>
            <Link to={ROUTE_PATHS.PRODUCTS} className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">{t('publicHome.actions.checkStock', { defaultValue: 'Kiểm tra tồn kho' })}</Link>
          </div>
          <div className="mt-4 public-grid-3">
            <article className="public-concern-card">TP.HCM | 120+ chi nhanh</article>
            <article className="public-concern-card">Ha Noi | 80+ chi nhanh</article>
            <article className="public-concern-card">Đà Nẵng | 30+ chi nhánh</article>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PublicHomePage;
