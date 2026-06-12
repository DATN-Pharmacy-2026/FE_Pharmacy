import React from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@stores/toast.store';
import { Sparkles, ArrowRight } from 'lucide-react';

const PromoBannerSection: React.FC = () => {
  const { t } = useTranslation(['public', 'common']);
  const toast = useToast();

  const handleMarketingAction = () => {
    toast.push(t('common.featureInDevelopment', { defaultValue: 'Tính năng đang phát triển' }), 'info');
  };

  return (
    <section className="mx-auto max-w-[1200px] px-4 md:px-6 mb-12">
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#0B5FFF] to-[#2F7BFF] p-8 md:p-10 shadow-lg">
        
        {/* Decorative elements */}
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white opacity-10 mix-blend-overlay blur-2xl" />
        <div className="absolute -bottom-20 right-20 h-60 w-60 rounded-full bg-white opacity-10 mix-blend-overlay blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex-1 text-center md:text-left">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              <Sparkles size={14} />
              <span>PharmPlus</span>
            </div>
            <h2 className="mb-2 text-2xl md:text-3xl font-bold text-white leading-snug">
              {t('publicHome.promo.title', { defaultValue: 'Ưu đãi chăm sóc sức khỏe' })}
            </h2>
            <p className="text-white/80 md:text-lg max-w-xl">
              {t('publicHome.promo.description', { defaultValue: 'Khám phá các sản phẩm chính hãng và dịch vụ tư vấn tận tâm từ hệ thống PharmPlus.' })}
            </p>
          </div>
          
          <div className="flex shrink-0 flex-col sm:flex-row gap-3">
            <button
              onClick={handleMarketingAction}
              className="group flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0B5FFF] transition-all hover:bg-slate-50 hover:shadow-md"
            >
              {t('publicHome.promo.viewDeals', { defaultValue: 'Xem ưu đãi' })}
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button
              onClick={handleMarketingAction}
              className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20"
            >
              {t('publicHome.promo.askNow', { defaultValue: 'Tư vấn ngay' })}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromoBannerSection;
