import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { ShieldCheck, Truck, Stethoscope } from 'lucide-react';
import { useToast } from '@stores/toast.store';

interface HeroSectionProps {
  currentIndex?: number;
  onSelectSlide?: (index: number) => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({ currentIndex = 0, onSelectSlide }) => {
  const { t } = useTranslation(['public', 'common']);
  const toast = useToast();

  const handleAskPharmacist = () => {
    toast.push(t('common.featureInDevelopment', { defaultValue: 'Tính năng đang phát triển' }), 'info');
  };

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 md:px-6 pt-4">
      <div className="relative w-full overflow-hidden rounded-[24px] shadow-[0_16px_40px_rgba(15,23,42,0.08)] flex flex-col md:flex-row md:items-center bg-[#f4f8ff] min-h-[680px] sm:min-h-[700px] md:min-h-[360px]">

        {/* Full Background Image */}
        <img
          src="/images/hero/hero_banner_v3.png"
          alt={t('publicHome.hero.title', { defaultValue: 'Chăm sóc sức khỏe cả gia đình' })}
          className="absolute inset-0 h-full w-full object-cover object-right-bottom md:object-[85%_100%]"
        />

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-[640px] px-6 py-6 md:py-8 md:px-10 flex flex-col text-left">
          <h1 className="text-[28px] sm:text-[32px] md:text-[40px] font-extrabold text-[#0F172A] leading-tight mb-2">
            {t('publicHome.hero.title', { defaultValue: 'Chăm sóc sức khỏe cả gia đình' })}
          </h1>
          <p className="text-sm md:text-base font-medium text-[#64748B] mb-1">
            {t('publicHome.hero.subtitle', { defaultValue: 'Sản phẩm chính hãng • Giá tốt mỗi ngày' })}
          </p>
          <p className="text-sm md:text-base font-medium text-[#64748B] mb-6">
            {t('publicHome.hero.description', { defaultValue: 'Dược sĩ đồng hành • Giao nhanh trong ngày' })}
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-start mb-8 md:mt-2">
            <Link
              to={ROUTE_PATHS.PRODUCTS}
              className="rounded-full bg-[#0B5FFF] font-bold shadow-[0_8px_20px_rgba(11,95,255,0.28)] transition hover:bg-[#0847C4] hover:shadow-[0_10px_24px_rgba(11,95,255,0.34)] w-full sm:w-auto text-center"
              style={{
                color: '#ffffff',
                height: '44px',
                padding: '0 32px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                lineHeight: '1'
              }}
            >
              {t('publicHome.hero.buyNow', { defaultValue: 'Mua ngay' })}
            </Link>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap items-center justify-start gap-x-4 md:gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-[#0B5FFF]" size={18} md:size={20} strokeWidth={2} />
              <span className="text-[12px] md:text-[13px] font-bold text-[#0F172A] whitespace-nowrap">
                {t('publicHome.hero.badge.genuine', { defaultValue: '100% chính hãng' })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Stethoscope className="text-[#0B5FFF]" size={18} md:size={20} strokeWidth={2} />
              <span className="text-[12px] md:text-[13px] font-bold text-[#0F172A] whitespace-nowrap">
                {t('publicHome.hero.badge.pharmacist', { defaultValue: 'Dược sĩ tư vấn' })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="text-[#0B5FFF]" size={18} md:size={20} strokeWidth={2} />
              <span className="text-[12px] md:text-[13px] font-bold text-[#0F172A] whitespace-nowrap">
                {t('publicHome.hero.badge.fastDelivery', { defaultValue: 'Giao nhanh 2h' })}
              </span>
            </div>
          </div>
        </div>

        {/* Slider Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {Array.from({ length: 3 }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => onSelectSlide?.(idx)}
              className={`h-2 rounded-full transition-all ${idx === currentIndex ? 'w-6 bg-[#0B5FFF]' : 'w-2 bg-gray-300 md:bg-white/60 hover:bg-gray-400 md:hover:bg-white'
                }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
