import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTE_PATHS } from '@routes/route-paths';
import { Pill, MessageCircleQuestion, PackageSearch, MapPin, ShieldCheck } from 'lucide-react';
import { useToast } from '@stores/toast.store';

const QuickActionsSection: React.FC = () => {
  const { t } = useTranslation(['public', 'common']);
  const toast = useToast();
  const navigate = useNavigate();

  const handleAction = (e: React.MouseEvent, path?: string) => {
    e.preventDefault();
    if (path) {
      navigate(path);
    } else {
      toast.push(t('common.featureInDevelopment', { defaultValue: 'Tính năng đang phát triển' }), 'info');
    }
  };

  const actions = [
    {
      icon: <Pill size={20} className="text-[#0B5FFF]" strokeWidth={1.5} />,
      title: t('publicHome.quickActions.buyMedicine.title', { defaultValue: 'Cần mua thuốc' }),
      desc: t('publicHome.quickActions.buyMedicine.description', { defaultValue: 'Tìm và mua thuốc nhanh' }),
      path: ROUTE_PATHS.PRODUCTS,
    },
    {
      icon: <MessageCircleQuestion size={20} className="text-[#0B5FFF]" strokeWidth={1.5} />,
      title: t('publicHome.quickActions.askPharmacist.title', { defaultValue: 'Tư vấn dược sĩ' }),
      desc: t('publicHome.quickActions.askPharmacist.description', { defaultValue: 'Chat với dược sĩ ngay' }),
      path: undefined, // Will trigger "Feature in development" if no route
    },
    {
      icon: <PackageSearch size={20} className="text-[#0B5FFF]" strokeWidth={1.5} />,
      title: t('publicHome.quickActions.myOrders.title', { defaultValue: 'Đơn của tôi' }),
      desc: t('publicHome.quickActions.myOrders.description', { defaultValue: 'Theo dõi đơn hàng' }),
      path: ROUTE_PATHS.MY_ORDERS,
    },
    {
      icon: <MapPin size={20} className="text-[#0B5FFF]" strokeWidth={1.5} />,
      title: t('publicHome.quickActions.findPharmacy.title', { defaultValue: 'Tìm nhà thuốc' }),
      desc: t('publicHome.quickActions.findPharmacy.description', { defaultValue: 'Hệ thống nhà thuốc' }),
      path: ROUTE_PATHS.STORES,
    },
    {
      icon: <ShieldCheck size={20} className="text-[#0B5FFF]" strokeWidth={1.5} />,
      title: t('publicHome.quickActions.verifyMedicine.title', { defaultValue: 'Tra thuốc chính hãng' }),
      desc: t('publicHome.quickActions.verifyMedicine.description', { defaultValue: 'Kiểm tra nguồn gốc' }),
      path: ROUTE_PATHS.PRODUCTS, // Using products route as fallback for now
    },
  ];

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 md:px-6 mb-8">
      <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0">
        {actions.map((action, index) => (
          <div key={index} className="flex-none min-w-[200px] lg:min-w-0 lg:w-auto lg:flex-1">
            <Link
              to={action.path || '#'}
              onClick={(e) => handleAction(e, action.path)}
              className="flex h-[68px] items-center gap-3 rounded-2xl border border-[#D6E6FF] bg-white px-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0B5FFF] hover:shadow-md"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF3FF] text-[#0B5FFF]">
                {action.icon}
              </div>
              <div className="flex flex-col min-w-0 text-left">
                <span className="block truncate text-[14px] font-bold text-[#0F172A] leading-tight">{action.title}</span>
                <span className="block truncate mt-0.5 text-[12px] font-medium text-[#64748B] leading-tight">{action.desc}</span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
};

export default QuickActionsSection;
