import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Navigation, Store } from 'lucide-react';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useToast } from '@stores/toast.store';

const BranchFinderSection: React.FC = () => {
  const { t } = useTranslation(['public']);
  const { push } = useToast();

  const handleCheckStock = (e: React.MouseEvent) => {
    // If you want to show a toast instead of navigating:
    // e.preventDefault();
    // push(t('common.featureInDevelopment', { defaultValue: 'Tính năng đang phát triển' }), 'info');
  };

  return (
    <section className="mx-auto max-w-[1200px] px-4 md:px-6 mb-16">
      <div 
        className="flex flex-col md:flex-row items-center justify-between rounded-[24px] border border-[#D6E6FF] p-8 md:p-12"
        style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #EAF3FF 100%)',
          boxShadow: '0 16px 40px rgba(15, 23, 42, 0.08)'
        }}
      >
        <div className="flex-1 max-w-lg mb-8 md:mb-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#0B5FFF] shadow-sm mb-4 border border-[#D6E6FF]">
            <MapPin size={16} />
            Hệ thống nhà thuốc
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#0F172A] mb-4 leading-tight">
            {t('publicHome.branchFinder.title', { defaultValue: 'Tìm chi nhánh gần bạn' })}
          </h2>
          <p className="text-lg text-[#64748B] mb-8">
            {t('publicHome.branchFinder.description', {
              defaultValue: 'Kiểm tra chi nhánh còn hàng và chọn nhận tại nhà thuốc theo khu vực.',
            })}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link 
              to={ROUTE_PATHS.STORES} 
              className="flex items-center gap-2 rounded-[14px] bg-[#0B5FFF] px-6 py-3.5 font-bold text-white transition-all hover:bg-[#0847C4] hover:shadow-lg"
            >
              <Navigation size={20} />
              {t('publicHome.branchFinder.findBranch', { defaultValue: 'Tìm chi nhánh' })}
            </Link>
            <Link 
              to={ROUTE_PATHS.PRODUCTS} 
              onClick={handleCheckStock}
              className="flex items-center gap-2 rounded-[14px] border border-[#D6E6FF] bg-white px-6 py-3.5 font-bold text-[#0F172A] transition-all hover:border-[#0B5FFF] hover:text-[#0B5FFF] hover:shadow-sm"
            >
              <Store size={20} />
              {t('publicHome.branchFinder.checkStock', { defaultValue: 'Kiểm tra tồn kho' })}
            </Link>
          </div>
        </div>

        <div className="flex-1 flex justify-center md:justify-end relative">
          <div className="relative w-64 h-64 md:w-80 md:h-80 rounded-full bg-[#D6E6FF]/30 flex items-center justify-center animate-[pulse_4s_ease-in-out_infinite]">
            <div className="absolute w-48 h-48 md:w-60 md:h-60 rounded-full bg-[#D6E6FF]/50 flex items-center justify-center">
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-white shadow-xl flex items-center justify-center">
                <MapPin size={64} className="text-[#0B5FFF]" strokeWidth={1.5} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BranchFinderSection;
