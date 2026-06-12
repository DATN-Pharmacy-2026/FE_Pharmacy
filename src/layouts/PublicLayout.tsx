import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { usePublicSession } from '@stores/public-session.store';
import GlobalSearch from '@components/public/GlobalSearch';
import CartDrawer from '@components/public/CartDrawer';
import ChatbotWidget from '@components/public/chatbot/ChatbotWidget';
import { availabilityService } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { useAuth } from '@hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { useToast } from '@stores/toast.store';
import { CircleUserRound, ChevronRight, ShieldCheck, Truck, RefreshCcw, Phone, Mail, MapPin, Facebook, Youtube } from 'lucide-react';

const PublicLayout: React.FC = () => {
  const toast = useToast();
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

  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location]);

  return (
    <div className="public-site public-bg min-h-screen bg-[#F5F9FF]" data-testid="public-layout">
      {/* A. Utility Bar */}
      <div className="hidden bg-[#0847C4] text-white md:block">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-1.5 text-[13px] font-medium">
          <span>{t('publicLayout.top.pharmacyFreeConsult', { defaultValue: 'Dược sĩ tư vấn miễn phí - Giao nhanh trong ngày' })}</span>
          <span>{t('publicLayout.top.hotline', { defaultValue: 'Hotline: 1800 6868' })}</span>
        </div>
      </div>

      {/* B & C. Main Header & Nav Bar (Sticky) */}
      <header data-testid="public-header" className="sticky top-0 z-50 w-full border-b border-[#E2E8F0] bg-white shadow-[0_4px_16px_rgba(15,23,42,0.06)]">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          {/* Main Header */}
          <div className="flex h-[72px] items-center justify-between gap-4 md:gap-8">
            <Link to={ROUTE_PATHS.HOME} className="text-2xl font-bold text-[#0B5FFF] shrink-0">
              {t('publicLayout.brand')}
            </Link>

            <div className="hidden flex-1 md:block max-w-[480px]">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <CartDrawer />

              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    data-testid="public-nav-account"
                    className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                  >
                    <CircleUserRound size={22} strokeWidth={2} aria-hidden="true" className="text-[#0B5FFF]" />
                    <span className="hidden md:inline">{t('publicLayout.account')}</span>
                  </button>
                  {accountMenuOpen && (
                    <div className="absolute right-0 top-12 z-40 w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      <Link
                        to={ROUTE_PATHS.MY_ACCOUNT}
                        className="block w-full rounded px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
                        onClick={() => setAccountMenuOpen(false)}
                      >
                        {t('publicLayout.auth.myAccount')}
                      </Link>
                      <button
                        type="button"
                        className="block w-full rounded px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void handleLogout();
                        }}
                      >
                        {t('publicLayout.auth.logout', { defaultValue: 'Đăng xuất' })}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  data-testid="public-nav-account"
                  to={ROUTE_PATHS.LOGIN}
                  className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
                >
                  <CircleUserRound size={22} strokeWidth={2} aria-hidden="true" className="text-[#0B5FFF]" />
                  <span className="hidden md:inline">{t('publicLayout.auth.login', { defaultValue: 'Đăng nhập' })}</span>
                </Link>
              )}
            </div>
          </div>

          <div className="pb-3 md:hidden">
            <GlobalSearch />
          </div>

          {/* Navigation Bar */}
          <nav className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-3 no-scrollbar">
            <NavLink
              data-testid="public-nav-products"
              to="/#products"
              className={({ isActive }) => `whitespace-nowrap rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${window.location.hash === '#products' || (isActive && !window.location.hash) ? 'text-[#0B5FFF] bg-slate-50' : 'text-[#334155] hover:text-[#0B5FFF] hover:bg-slate-50'}`}
            >
              {t('publicLayout.nav.products', { defaultValue: 'Sản phẩm' })}
            </NavLink>
            <NavLink
              data-testid="public-nav-categories"
              to="/#categories"
              className={({ isActive }) => `whitespace-nowrap rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${window.location.hash === '#categories' || (isActive && !window.location.hash) ? 'text-[#0B5FFF] bg-slate-50' : 'text-[#334155] hover:text-[#0B5FFF] hover:bg-slate-50'}`}
            >
              {t('publicLayout.nav.categories', { defaultValue: 'Danh mục' })}
            </NavLink>
            <NavLink
              data-testid="public-nav-promotions"
              to="/#promotions"
              className={({ isActive }) => `whitespace-nowrap rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${window.location.hash === '#promotions' || (isActive && !window.location.hash) ? 'text-[#0B5FFF] bg-slate-50' : 'text-[#334155] hover:text-[#0B5FFF] hover:bg-slate-50'}`}
            >
              {t('publicLayout.nav.promotions', { defaultValue: 'Khuyến mãi' })}
            </NavLink>
            <NavLink
              data-testid="public-nav-stores"
              to={ROUTE_PATHS.STORES}
              className={({ isActive }) => `whitespace-nowrap rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${isActive ? 'text-[#0B5FFF] bg-slate-50' : 'text-[#334155] hover:text-[#0B5FFF] hover:bg-slate-50'}`}
            >
              {t('publicLayout.nav.stores', { defaultValue: 'Nhà thuốc' })}
            </NavLink>
            <NavLink
              data-testid="public-nav-wishlist"
              to={ROUTE_PATHS.WISHLIST}
              className={({ isActive }) => `whitespace-nowrap rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${isActive ? 'text-[#0B5FFF] bg-slate-50' : 'text-[#334155] hover:text-[#0B5FFF] hover:bg-slate-50'}`}
            >
              {t('publicLayout.nav.wishlist', { defaultValue: 'Yêu thích' })}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="public-main fade-up pb-10">
        <Outlet />
      </main>

      {/* NEW FOOTER */}
      <footer data-testid="public-footer" className="bg-white border-t border-[#E2E8F0]">
        
        {/* Top Section: Columns */}
        <div className="w-full px-4 py-6 md:px-8 lg:px-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-8">
                
                {/* Col 1: Brand & Contact */}
                <div className="flex flex-col gap-4">
                  {/* Brand Logo */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B5FFF]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                    </div>
                    <span className="text-xl font-bold text-[#0B5FFF]">PharmPlus</span>
                  </div>
                  
                  <p className="text-sm text-[#475569] leading-6 max-w-[280px]">
                    Hệ thống nhà thuốc chính hãng, tư vấn dược sĩ và giao thuốc nhanh chóng, tiện lợi.
                  </p>
                  
                  <div className="flex flex-col gap-3 mt-1">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F5FF]">
                        <Phone className="h-4 w-4 text-[#0B5FFF]" />
                      </div>
                      <div>
                        <p className="text-xs text-[#64748B]">Hotline</p>
                        <p className="text-sm font-bold text-[#0B5FFF]">1800 6868</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F5FF]">
                        <Mail className="h-4 w-4 text-[#0B5FFF]" />
                      </div>
                      <div>
                        <p className="text-xs text-[#64748B]">Email</p>
                        <p className="text-sm font-semibold text-[#0F172A]">support@pharmplus.vn</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <a href="#" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F5FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white transition-colors">
                      <Facebook className="h-3.5 w-3.5" />
                    </a>
                    <a href="#" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F5FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white transition-colors">
                      <span className="text-[10px] font-bold">Zalo</span>
                    </a>
                    <a href="#" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F5FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white transition-colors">
                      <Youtube className="h-3.5 w-3.5" />
                    </a>
                    <a href="#" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F5FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white transition-colors">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
                    </a>
                  </div>
                </div>

                {/* Col 2: Hỗ trợ khách hàng */}
                <div className="flex flex-col gap-4">
                  <h3 className="font-bold text-base text-[#0F172A] mb-1">Hỗ trợ khách hàng</h3>
                  <div className="flex flex-col gap-2.5">
                    <Link to={ROUTE_PATHS.MY_ACCOUNT} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Tài khoản của tôi
                    </Link>
                    <Link to={ROUTE_PATHS.MY_ORDERS} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Tra cứu đơn hàng
                    </Link>
                    <Link to={ROUTE_PATHS.STORES} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Hệ thống nhà thuốc
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Hướng dẫn đặt hàng
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Câu hỏi thường gặp
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Liên hệ hỗ trợ
                    </Link>
                  </div>
                </div>

                {/* Col 3: Chính sách */}
                <div className="flex flex-col gap-4">
                  <h3 className="font-bold text-base text-[#0F172A] mb-1">Chính sách</h3>
                  <div className="flex flex-col gap-2.5">
                    <Link to={ROUTE_PATHS.PROMOTIONS} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Khuyến mãi và voucher
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Chính sách giao nhận
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Chính sách đổi trả
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Chính sách bảo mật
                    </Link>
                    <Link to="#" className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Điều khoản sử dụng
                    </Link>
                  </div>
                </div>

                {/* Col 4: Thông tin nhà thuốc */}
                <div className="flex flex-col gap-4">
                  <h3 className="font-bold text-base text-[#0F172A] mb-1">Thông tin nhà thuốc</h3>
                  <div className="flex flex-col gap-2.5">
                    <Link to="#" onClick={(e) => { e.preventDefault(); toast.push('Tính năng đang phát triển', 'info'); }} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Cam kết hàng chính hãng
                    </Link>
                    <Link to="#" onClick={(e) => { e.preventDefault(); toast.push('Tính năng đang phát triển', 'info'); }} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Tư vấn dược sĩ online
                    </Link>
                    <Link to="#" onClick={(e) => { e.preventDefault(); toast.push('Tính năng đang phát triển', 'info'); }} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Kiểm tra thuốc chính hãng
                    </Link>
                    <Link to="#" onClick={(e) => { e.preventDefault(); toast.push('Tính năng đang phát triển', 'info'); }} className="block text-sm text-[#0B5FFF] hover:text-[#0847C4] transition-colors">
                      Hướng dẫn mua thuốc an toàn
                    </Link>
                  </div>
                </div>

                {/* Col 5: Chi nhánh & thanh toán */}
                <div className="flex flex-col gap-4">
                  <h3 className="font-bold text-base text-[#0F172A] mb-1">Chi nhánh & thanh toán</h3>
                  
                  <div className="flex items-start gap-2 mt-1">
                    <MapPin className="h-4 w-4 text-[#0B5FFF] shrink-0 mt-0.5" />
                    <p className="text-sm text-[#475569] leading-6">
                      TP.HCM - Hà Nội - Đà Nẵng và 30+ tỉnh thành khác
                    </p>
                  </div>

                  <div className="w-full h-px bg-slate-100 my-1"></div>

                  <p className="text-sm text-[#475569] font-medium">Phương thức thanh toán</p>
                  <div className="flex flex-wrap gap-2">
                    <div className="flex h-7 items-center justify-center rounded border border-slate-200 bg-white px-2.5 shadow-sm">
                      <span className="text-xs font-bold text-green-600">COD</span>
                    </div>
                    <div className="flex h-7 items-center justify-center rounded border border-slate-200 bg-white px-2.5 shadow-sm">
                      <div className="flex items-center gap-1">
                        <div className="flex gap-0.5">
                          <div className="h-2.5 w-1 bg-red-600 skew-x-[-15deg]"></div>
                          <div className="h-2.5 w-1 bg-blue-600 skew-x-[-15deg]"></div>
                        </div>
                        <span className="text-[10px] font-bold text-[#0F172A]">VNPay</span>
                      </div>
                    </div>
                    <div className="flex h-7 items-center justify-center rounded border border-slate-200 bg-white px-2.5 shadow-sm">
                      <span className="text-xs font-bold text-[#A50064]">MoMo</span>
                    </div>
                    <div className="flex h-7 items-center justify-center rounded border border-slate-200 bg-white px-2.5 shadow-sm">
                      <span className="text-xs font-bold text-[#0068FF]">ZaloPay</span>
                    </div>
                  </div>
                </div>

            </div>
          </div>


        {/* Copyright */}
        <div className="border-t border-slate-100 bg-white py-3">
          <div className="mx-auto w-full px-4 md:px-6">
            <p className="text-center text-xs font-medium text-[#64748B]">
              © 2026 PharmPlus. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
      <ChatbotWidget />
    </div>
  );
};

export default PublicLayout;
