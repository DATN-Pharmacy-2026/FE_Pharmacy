import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { usePublicSession } from '@stores/public-session.store';
import GlobalSearch from '@components/public/GlobalSearch';
import CartDrawer from '@components/public/CartDrawer';
import ChatbotWidget from '@components/public/chatbot/ChatbotWidget';
import { availabilityService } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { useAuth } from '@hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { CircleUserRound } from 'lucide-react';

const PublicLayout: React.FC = () => {
  const { t } = useTranslation('public');
  const REGION_OPTIONS = [
    { value: 'all', label: t('publicLayout.regions.all') },
    { value: 'hcm', label: t('publicLayout.regions.hcm') },
    { value: 'hn', label: t('publicLayout.regions.hn') },
    { value: 'dn', label: t('publicLayout.regions.dn') },
    { value: 'other', label: t('publicLayout.regions.other') },
  ];

  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  const { selectedRegion, selectedBranchId, setSelectedRegion, setSelectedBranchId } = usePublicSession();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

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
  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.HOME, { replace: true });
  };

  return (
    <div className="public-site public-bg min-h-screen" data-testid="public-layout">
      <header data-testid="public-header" className="public-header">
        <div className="public-notice">
          <div className="public-container flex items-center justify-between py-1">
            <span>{t('publicLayout.top.freeConsulting')}</span>
            <span className="font-semibold">{t('publicLayout.top.hotline')}</span>
          </div>
        </div>

        <div className="public-container">
          <div className="public-header-main">
            <Link to={ROUTE_PATHS.HOME} className="public-logo">{t('publicLayout.brand')}</Link>
            <Link to={ROUTE_PATHS.PUBLIC_CATEGORIES} className="public-category-button public-head-desktop-only">
              {t('publicLayout.nav.categories')}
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
                  <option value="">{t('publicLayout.nearestBranch')}</option>
                  {branchOptions.map((branch) => (
                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                  ))}
                </select>
              </div>
              <CartDrawer />
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    data-testid="public-nav-account"
                    className="public-head-chip inline-flex items-center gap-2"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                  >
                    <CircleUserRound size={22} strokeWidth={2.2} aria-hidden="true" />
                    {t('publicLayout.account')}
                  </button>
                  {accountMenuOpen && (
                    <div className="absolute right-0 top-12 z-40 min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      <Link
                        to={ROUTE_PATHS.MY_ACCOUNT}
                        className="block rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                        onClick={() => setAccountMenuOpen(false)}
                      >
                        {t('publicLayout.auth.myAccount')}
                      </Link>
                      <button
                        type="button"
                        className="block w-full rounded px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void handleLogout();
                        }}
                      >
                        {t('publicLayout.auth.logout')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link data-testid="public-nav-account" to={ROUTE_PATHS.LOGIN} className="public-head-chip inline-flex items-center gap-2">
                  <CircleUserRound size={22} strokeWidth={2.2} aria-hidden="true" />
                  {t('publicLayout.account')}
                </Link>
              )}
            </div>
          </div>

          <div className="public-mobile-search public-search-prominent">
            <GlobalSearch />
          </div>

          <div className="public-inline public-subnav pb-2 text-xs">
            <span data-testid="public-cart-mode">{isAuthenticated ? t('publicLayout.customerCart') : t('publicLayout.guestCart')}</span>
            {!isAuthenticated ? (
              <>
                <Link to={ROUTE_PATHS.LOGIN}>{t('publicLayout.auth.login')}</Link>
                <Link to={ROUTE_PATHS.REGISTER}>{t('publicLayout.auth.register')}</Link>
              </>
            ) : null}
            <Link data-testid="public-nav-notifications" to={ROUTE_PATHS.MY_NOTIFICATIONS}>{t('publicLayout.auth.notifications')}</Link>
          </div>

          <nav className="public-category-nav">
            <NavLink data-testid="public-nav-products" to={ROUTE_PATHS.PRODUCTS} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>{t('publicLayout.nav.products')}</NavLink>
            <NavLink data-testid="public-nav-categories" to={ROUTE_PATHS.PUBLIC_CATEGORIES} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>{t('publicLayout.nav.categories')}</NavLink>
            <NavLink data-testid="public-nav-promotions" to={ROUTE_PATHS.PROMOTIONS} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>{t('publicLayout.nav.promotions')}</NavLink>
            <NavLink data-testid="public-nav-stores" to={ROUTE_PATHS.STORES} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>{t('publicLayout.nav.stores')}</NavLink>
            <NavLink data-testid="public-nav-wishlist" to={ROUTE_PATHS.WISHLIST} className={({ isActive }) => `public-category-link${isActive ? ' is-active' : ''}`}>{t('publicLayout.nav.wishlist')}</NavLink>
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
              <h3 className="public-footer-title">{t('publicLayout.footer.brandTitle')}</h3>
              <div className="public-footer-list">
                <span>{t('publicLayout.footer.brandDesc')}</span>
                <span>{t('publicLayout.top.hotline')}</span>
                <span>{t('publicLayout.footer.email')}</span>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">{t('publicLayout.footer.supportTitle')}</h3>
              <div className="public-footer-list">
                <Link to={ROUTE_PATHS.MY_ACCOUNT}>{t('publicLayout.footer.myAccount')}</Link>
                <Link to={ROUTE_PATHS.MY_ORDERS}>{t('publicLayout.footer.trackOrder')}</Link>
                <Link to={ROUTE_PATHS.STORES}>{t('publicLayout.footer.storeSystem')}</Link>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">{t('publicLayout.footer.policyTitle')}</h3>
              <div className="public-footer-list">
                <Link to={ROUTE_PATHS.PROMOTIONS}>{t('publicLayout.footer.promoVoucher')}</Link>
                <Link to={ROUTE_PATHS.CHECKOUT}>{t('publicLayout.footer.shippingPolicy')}</Link>
                <Link to={ROUTE_PATHS.PAYMENT_FAILED}>{t('publicLayout.footer.returnRefund')}</Link>
              </div>
            </section>

            <section>
              <h3 className="public-footer-title">{t('publicLayout.footer.branchPaymentTitle')}</h3>
              <div className="public-footer-list">
                <span>{t('publicLayout.footer.cities')}</span>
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
            {t('publicLayout.footer.copyright')}
          </div>
        </div>
      </footer>
      <ChatbotWidget />
    </div>
  );
};

export default PublicLayout;
