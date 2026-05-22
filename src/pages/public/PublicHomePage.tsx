import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useSeo } from '@hooks/useSeo';
import { catalogService } from '@services/catalog/catalog.service';
import type { Brand, Category, Product } from '@services/catalog/catalog.types';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { useCartState } from '@stores/cart.store';
import { formatCurrencyVnd } from '@utils/formatters';

const concerns = ['Cam sot', 'Xuong khop', 'Mat ngu', 'Tieu duong', 'Huyet ap', 'Da nhay cam'];

const PublicHomePage: React.FC = () => {
  const toast = useToast();
  const { refreshCart } = useCartState();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [bestSelling, setBestSelling] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  useSeo('Nha thuoc truc tuyen | PharmPlus', 'Tim kiem thuoc, kiem tra chi nhanh gan ban va dat mua nhanh.');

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

  const visibleCategories = useMemo(() => categories, [categories]);
  const visibleBrands = useMemo(() => brands, [brands]);

  const onAddToCart = async (product: Product) => {
    try {
      setAddingId(product.id);
      await cartApi.addItem(product.id, 1);
      await refreshCart();
      toast.push('Da them san pham vao gio.', 'success');
    } catch {
      toast.push('Khong the them vao gio hang.', 'error');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div data-testid="public-home-page" className="public-home">
      <section data-testid="home-banner" className="public-hero public-section">
        <h1>Nha thuoc truc tuyen chuan duoc si</h1>
        <p className="mt-2 text-white/90">Dat thuoc nhanh, kiem tra chi nhanh con hang va nhan tu van dung thuoc an toan.</p>
        <div className="mt-4 public-inline">
          <Link data-testid="public-products-link" to={ROUTE_PATHS.PRODUCTS} className="brand-btn rounded px-4 py-2 text-sm font-semibold">
            Tim thuoc ngay
          </Link>
          <Link data-testid="public-stores-link" to={ROUTE_PATHS.STORES} className="rounded border border-white/80 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
            Chon chi nhanh
          </Link>
        </div>
        <div className="public-hero-carousel" aria-label="hero-carousel">
          <article className="public-hero-slide">Giao nhanh trong 2h tai noi thanh</article>
          <article className="public-hero-slide">Uu dai thanh vien moi moi ngay</article>
          <article className="public-hero-slide">Duoc si truc tong dai 24/7</article>
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Danh muc nhanh</h2>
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
              <p className="mt-1 text-sm">San pham chinh hang, tu van dung thuoc dung cach.</p>
            </Link>
          ))}
          {!loading && visibleCategories.length === 0 && (
            <article className="public-shortcut-card">
              <h3 className="text-base">{loadError ? 'Khong tai duoc danh muc' : 'Chua co danh muc'}</h3>
              <p className="mt-1 text-sm">Vui long thu lai sau.</p>
            </article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-promo-banner">
          <h2>Khuyen mai suc khoe thang nay</h2>
          <p className="mt-1">Giam den 30% cho nhom vitamin va san pham cham soc gia dinh.</p>
          <Link to={ROUTE_PATHS.PROMOTIONS} className="mt-3 inline-block text-sm font-semibold">Xem ngay</Link>
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>San pham noi bat</h2>
        </div>
        <div className="public-grid-4">
          {bestSelling.map((item) => (
            <article key={`${item.id}-featured`} data-testid="home-promotion-products" className="public-product-card">
              <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                <p className="public-product-card-title">{item.name}</p>
              </Link>
              <p className="mt-2 public-product-card-price">{item.basePrice ? formatCurrencyVnd(item.basePrice) : 'Lien he'}</p>
              <p className="mt-1 public-product-card-meta">{item.activeIngredient || 'San pham noi bat tu nha thuoc'}</p>
            </article>
          ))}
          {!loading && bestSelling.length === 0 && (
            <article className="public-product-card">
              <p className="public-product-card-title">{loadError ? 'Khong tai duoc san pham' : 'Chua co san pham'}</p>
              <p className="mt-1 public-product-card-meta">Vui long thu lai sau.</p>
            </article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Nhom van de suc khoe</h2>
        </div>
        <div className="public-grid-3">
          {concerns.map((item) => (
            <Link
              key={item}
              data-testid="home-needs-suggestions"
              className="public-concern-card"
              to={`${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(item)}`}
            >
              <h3 className="text-base">{item}</h3>
              <p className="mt-1 text-sm">Goi y san pham phu hop theo nhu cau cham soc.</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Ban chay tai PharmPlus</h2>
        </div>
        <div className="public-grid-4">
          {bestSelling.map((item) => (
            <article key={`${item.id}-best`} data-testid="home-best-selling-products" className="public-product-card">
              <Link to={ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', item.id)}>
                <p className="public-product-card-title">{item.name}</p>
              </Link>
              <p className="mt-2 public-product-card-price">{item.basePrice ? formatCurrencyVnd(item.basePrice) : 'Lien he'}</p>
              <p className="mt-1 public-product-card-meta">Dat mua nhieu trong tuan</p>
              <button
                type="button"
                data-testid="home-best-selling-add-to-cart"
                className="mt-3 rounded border border-slate-300 bg-white px-3 py-1 text-sm font-semibold hover:bg-slate-50"
                onClick={() => void onAddToCart(item)}
                disabled={addingId === item.id}
              >
                {addingId === item.id ? 'Dang them...' : 'Them vao gio'}
              </button>
            </article>
          ))}
          {!loading && bestSelling.length === 0 && (
            <article className="public-product-card">
              <p className="public-product-card-title">{loadError ? 'Khong tai duoc san pham ban chay' : 'Chua co san pham ban chay'}</p>
              <p className="mt-1 public-product-card-meta">Vui long thu lai sau.</p>
            </article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Thuong hieu duoc pham</h2>
        </div>
        <div className="public-grid-3">
          {visibleBrands.map((item) => (
            <Link key={item.id} className="public-brand-item" to={`${ROUTE_PATHS.PRODUCTS}?brandId=${encodeURIComponent(item.id)}`}>
              {item.name}
            </Link>
          ))}
          {!loading && visibleBrands.length === 0 && (
            <article className="public-brand-item">{loadError ? 'Khong tai duoc thuong hieu' : 'Chua co thuong hieu'}</article>
          )}
        </div>
      </section>

      <section className="public-section">
        <div className="public-branch-finder">
          <h2>Tim chi nhanh gan ban</h2>
          <p className="mt-1">Kiem tra chi nhanh con hang va chon nhan tai nha thuoc theo khu vuc.</p>
          <div className="mt-4 public-inline">
            <Link to={ROUTE_PATHS.STORES} className="brand-btn rounded px-4 py-2 text-sm font-semibold">Tim chi nhanh</Link>
            <Link to={ROUTE_PATHS.PRODUCTS} className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">Kiem tra ton kho</Link>
          </div>
          <div className="mt-4 public-grid-3">
            <article className="public-concern-card">TP.HCM | 120+ chi nhanh</article>
            <article className="public-concern-card">Ha Noi | 80+ chi nhanh</article>
            <article className="public-concern-card">Da Nang | 30+ chi nhanh</article>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PublicHomePage;
