import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useSeo } from '@hooks/useSeo';

const categories = ['Thuoc cam cum', 'Vitamin', 'Tieu hoa', 'Cham soc me be', 'Da lieu', 'Thiet bi y te'];
const concerns = ['Cam sot', 'Xuong khop', 'Mat ngu', 'Tieu duong', 'Huyet ap', 'Da nhay cam'];
const brands = ['DHG Pharma', 'Traphaco', 'Doppelherz', 'Blackmores', 'Nature Made', 'Rohto'];
const products = [
  { name: 'Paracetamol 500mg', price: '35.000d', meta: 'Ho tro ha sot, giam dau' },
  { name: 'Vitamin C 1000mg', price: '120.000d', meta: 'Tang de khang' },
  { name: 'Men vi sinh Probiotic', price: '180.000d', meta: 'Ho tro tieu hoa' },
  { name: 'Dau gio xanh', price: '28.000d', meta: 'Lam am, giam nhuc dau' },
];

const PublicHomePage: React.FC = () => {
  useSeo('Nha thuoc truc tuyen | PharmPlus', 'Tim kiem thuoc, kiem tra chi nhanh gan ban va dat mua nhanh.');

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
          {categories.map((item) => (
            <article key={item} data-testid="home-featured-categories" className="public-shortcut-card">
              <h3 className="text-base">{item}</h3>
              <p className="mt-1 text-sm">San pham chinh hang, tu van dung thuoc dung cach.</p>
            </article>
          ))}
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
          {products.map((item) => (
            <article key={`${item.name}-featured`} data-testid="home-promotion-products" className="public-product-card">
              <p className="public-product-card-title">{item.name}</p>
              <p className="mt-2 public-product-card-price">{item.price}</p>
              <p className="mt-1 public-product-card-meta">{item.meta}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Nhom van de suc khoe</h2>
        </div>
        <div className="public-grid-3">
          {concerns.map((item) => (
            <article key={item} data-testid="home-needs-suggestions" className="public-concern-card">
              <h3 className="text-base">{item}</h3>
              <p className="mt-1 text-sm">Goi y san pham phu hop theo nhu cau cham soc.</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Ban chay tai PharmPlus</h2>
        </div>
        <div className="public-grid-4">
          {products.map((item) => (
            <article key={`${item.name}-best`} data-testid="home-best-selling-products" className="public-product-card">
              <p className="public-product-card-title">{item.name}</p>
              <p className="mt-2 public-product-card-price">{item.price}</p>
              <p className="mt-1 public-product-card-meta">Dat mua nhieu trong tuan</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-section">
        <div className="public-section-header">
          <h2>Thuong hieu duoc pham</h2>
        </div>
        <div className="public-grid-3">
          {brands.map((item) => (
            <article key={item} className="public-brand-item">
              {item}
            </article>
          ))}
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
