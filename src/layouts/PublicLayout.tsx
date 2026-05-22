import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { usePublicSession } from '@stores/public-session.store';
import GlobalSearch from '@components/public/GlobalSearch';
import CartDrawer from '@components/public/CartDrawer';
import { availabilityService } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { useAuth } from '@hooks/useAuth';

const REGION_OPTIONS = [
  { value: 'all', label: 'Tat ca khu vuc' },
  { value: 'hcm', label: 'TP.HCM' },
  { value: 'hn', label: 'Ha Noi' },
  { value: 'dn', label: 'Da Nang' },
  { value: 'other', label: 'Khu vuc khac' },
];

const PublicLayout: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { selectedRegion, selectedBranchId, setSelectedRegion, setSelectedBranchId } = usePublicSession();
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    const run = async () => {
      try {
        const region = selectedRegion || 'all';
        const items = await availabilityService.listBranches(region);
        setBranches(items);
      } catch {
        setBranches([]);
      }
    };
    void run();
  }, [selectedRegion]);

  useEffect(() => {
    if (selectedBranchId && !branches.find((item) => item.id === selectedBranchId)) {
      setSelectedBranchId('');
    }
  }, [branches, selectedBranchId, setSelectedBranchId]);

  const branchOptions = useMemo(() => branches.slice(0, 50), [branches]);

  return (
    <div className="public-site public-bg min-h-screen" data-testid="public-layout">
      <header data-testid="public-header" className="public-header">
        <div className="public-notice">
          <div className="public-container flex items-center justify-between py-1">
            <span>Duoc si tu van mien phi • Giao nhanh trong ngay</span>
            <span className="font-semibold">Hotline: 1800 6868</span>
          </div>
        </div>

        <div className="public-container">
          <div className="public-header-main">
            <Link to={ROUTE_PATHS.HOME} className="public-logo">PharmPlus</Link>
            <Link to={ROUTE_PATHS.PUBLIC_CATEGORIES} className="public-category-button public-head-desktop-only">
              Danh muc
            </Link>
            <div className="public-search-desktop public-search-prominent">
              <GlobalSearch />
            </div>
            <div className="public-head-actions">
              <div className="public-head-desktop-only public-head-chip">
                <select
                  data-testid="public-region-select"
                  value={selectedRegion || 'all'}
                  onChange={(event) => setSelectedRegion(event.target.value === 'all' ? '' : event.target.value)}
                >
                  {REGION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="public-head-desktop-only public-head-chip">
                <select
                  data-testid="public-branch-select"
                  value={selectedBranchId}
                  onChange={(event) => setSelectedBranchId(event.target.value)}
                >
                  <option value="">Chi nhanh gan ban</option>
                  {branchOptions.map((branch) => (
                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                  ))}
                </select>
              </div>
              <CartDrawer />
              <Link data-testid="public-nav-account" to={ROUTE_PATHS.MY_ACCOUNT} className="public-head-chip">Tai khoan</Link>
            </div>
          </div>

          <div className="public-mobile-search public-search-prominent">
            <GlobalSearch />
          </div>

          <div className="public-inline public-subnav pb-2 text-xs">
            <span data-testid="public-cart-mode">{isAuthenticated ? 'Customer cart' : 'Guest cart'}</span>
            <Link to={ROUTE_PATHS.LOGIN}>Dang nhap</Link>
            <Link to={ROUTE_PATHS.REGISTER}>Dang ky</Link>
            <Link data-testid="public-nav-notifications" to={ROUTE_PATHS.MY_NOTIFICATIONS}>Thong bao</Link>
          </div>

          <nav className="public-category-nav">
            <NavLink data-testid="public-nav-products" to={ROUTE_PATHS.PRODUCTS} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>San pham</NavLink>
            <NavLink data-testid="public-nav-categories" to={ROUTE_PATHS.PUBLIC_CATEGORIES} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>Danh muc</NavLink>
            <NavLink data-testid="public-nav-promotions" to={ROUTE_PATHS.PROMOTIONS} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>Khuyen mai</NavLink>
            <NavLink data-testid="public-nav-stores" to={ROUTE_PATHS.STORES} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>Nha thuoc</NavLink>
            <NavLink data-testid="public-nav-wishlist" to={ROUTE_PATHS.WISHLIST} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>Yeu thich</NavLink>
          </nav>
        </div>
      </header>
      <main className="public-main public-container fade-up">
        <Outlet />
      </main>
      <footer data-testid="public-footer" className="public-footer">
        <div className="public-container public-footer-main">
          <div className="public-footer-grid">
            <section>
              <h3 className="public-footer-title">PharmPlus Pharmacy</h3>
              <div className="public-footer-list">
                <span>He thong nha thuoc chinh hang, tu van duoc si va giao thuoc nhanh.</span>
                <span>Hotline: 1800 6868</span>
                <span>Email: support@pharmplus.vn</span>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">Ho tro khach hang</h3>
              <div className="public-footer-list">
                <Link to={ROUTE_PATHS.MY_ACCOUNT}>Tai khoan cua toi</Link>
                <Link to={ROUTE_PATHS.MY_ORDERS}>Tra cuu don hang</Link>
                <Link to={ROUTE_PATHS.STORES}>He thong nha thuoc</Link>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">Chinh sach</h3>
              <div className="public-footer-list">
                <Link to={ROUTE_PATHS.PROMOTIONS}>Khuyen mai va voucher</Link>
                <Link to={ROUTE_PATHS.CHECKOUT}>Chinh sach giao nhan</Link>
                <Link to={ROUTE_PATHS.PAYMENT_FAILED}>Doi tra va hoan tien</Link>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">Chi nhanh & thanh toan</h3>
              <div className="public-footer-list">
                <span>TP.HCM • Ha Noi • Da Nang</span>
                <div className="public-footer-payments">
                  <span className="public-footer-chip">COD</span>
                  <span className="public-footer-chip">VNPay</span>
                  <span className="public-footer-chip">MoMo</span>
                  <span className="public-footer-chip">ZaloPay</span>
                </div>
                <div className="public-footer-social">
                  <a href="#" aria-label="Facebook" className="public-footer-chip">Facebook</a>
                  <a href="#" aria-label="Zalo" className="public-footer-chip">Zalo</a>
                  <a href="#" aria-label="YouTube" className="public-footer-chip">YouTube</a>
                </div>
              </div>
            </section>
          </div>

          <div className="public-footer-bottom">
            © 2026 PharmPlus. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
