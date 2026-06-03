import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ClipboardCheck, PackageCheck, Star, Truck } from 'lucide-react';
import { AppCard, AppInput } from '@components/common';
import { useAuth } from '@hooks/useAuth';
import { accountService, type UserAddress } from '@services/public/account.service';
import { orderApi } from '@services/commerce/commerce.api';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useSeo } from '@hooks/useSeo';
import AccountNav from '@components/public/AccountNav';
import PublicActionButton from '@components/public/PublicActionButton';
import { useTranslation } from 'react-i18next';

type OrderPlacedState = {
  orderPlaced?: boolean;
  orderCode?: string;
  orderStatus?: string;
};

const purchaseStatuses = [
  { label: 'Chờ xác nhận', status: 'PENDING', icon: ClipboardCheck },
  { label: 'Chờ lấy hàng', status: 'CONFIRMED', icon: PackageCheck },
  { label: 'Chờ giao hàng', status: 'PROCESSING', icon: Truck },
  { label: 'Đánh giá', status: 'COMPLETED', icon: Star },
];

const AccountPage: React.FC = () => {
  const { t } = useTranslation('public');
  const location = useLocation();
  const orderPlacedState = (location.state || {}) as OrderPlacedState;
  useSeo(t('publicAccount.seoTitle'), t('publicAccount.seoDescription'));

  const { user } = useAuth();
  const [profile, setProfile] = useState(accountService.getProfile(user));
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [addressForm, setAddressForm] = useState({
    label: '',
    receiverName: '',
    phone: '',
    addressLine: '',
  });
  const [message, setMessage] = useState('');
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    setAddresses(accountService.getAddresses());
  }, []);

  useEffect(() => {
    const loadOrderCounts = async () => {
      const entries = await Promise.all(
        purchaseStatuses.map(async (item) => {
          try {
            const result = await orderApi.listMy({ page: 1, limit: 1, status: item.status });
            return [item.status, result.meta.total] as const;
          } catch {
            return [item.status, 0] as const;
          }
        }),
      );
      setOrderCounts(Object.fromEntries(entries));
    };

    void loadOrderCounts();
  }, []);

  return (
    <div data-testid="account-page" className="public-account-layout">
      <AccountNav />
      <div className="public-account-content space-y-4">
        <h1 className="text-2xl font-bold">{t('publicAccount.myAccount')}</h1>

        {orderPlacedState.orderPlaced ? (
          <AppCard className="border-emerald-200 bg-emerald-50 text-emerald-800 shadow-none">
            <div data-testid="account-order-success-message" className="font-semibold">
              Đặt hàng thành công
            </div>
            <p className="mt-1 text-sm">
              Mã đơn: {orderPlacedState.orderCode || '-'} · Trạng thái: {orderPlacedState.orderStatus || 'PENDING'}
            </p>
          </AppCard>
        ) : null}

        <AppCard className="border-slate-200 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Đơn mua</h2>
            <Link to={ROUTE_PATHS.MY_ORDERS} className="text-sm font-medium text-primary hover:underline">
              Xem lịch sử mua hàng
            </Link>
          </div>
          <div data-testid="purchase-status-shortcuts" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {purchaseStatuses.map((item) => {
              const Icon = item.icon;
              const count = orderCounts[item.status] || 0;

              return (
                <Link
                  key={item.status}
                  to={`${ROUTE_PATHS.MY_ORDERS}?status=${item.status}`}
                  className="relative flex flex-col items-center rounded-xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-primary hover:bg-primary/5"
                >
                  <div className="relative">
                    <Icon size={30} className="text-slate-800" />
                    {count > 0 ? (
                      <span className="absolute -right-3 -top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                        {count > 99 ? '99+' : count}
                      </span>
                    ) : null}
                  </div>
                  <span className="mt-2 text-sm font-medium text-slate-700">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </AppCard>

        <AppCard className="border-slate-200 shadow-none">
          <h2 className="text-lg font-semibold">{t('publicAccount.profile.title')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <AppInput label={t('publicAccount.profile.fullName')} value={profile.fullName || ''} onChange={(e) => setProfile((p: any) => ({ ...p, fullName: e.target.value }))} />
            <AppInput label={t('publicAccount.profile.email')} value={profile.email || ''} onChange={(e) => setProfile((p: any) => ({ ...p, email: e.target.value }))} />
            <AppInput label={t('publicAccount.profile.phone')} value={profile.phone || ''} onChange={(e) => setProfile((p: any) => ({ ...p, phone: e.target.value }))} />
          </div>
          <PublicActionButton
            className="mt-3 sm:w-auto"
            block={false}
            onClick={() => {
              accountService.saveProfile(profile);
              setMessage(t('publicAccount.messages.profileUpdated'));
            }}
          >
            {t('publicAccount.actions.saveProfile')}
          </PublicActionButton>
        </AppCard>

        <AppCard className="border-slate-200 shadow-none">
          <h2 className="text-lg font-semibold">{t('publicAccount.addressBook.title')}</h2>
          <div data-testid="address-book" className="mt-3 space-y-2">
            {addresses.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded border p-2">
                <div>
                  <p className="font-medium">{item.label} - {item.receiverName}</p>
                  <p className="text-sm text-slate-600">{item.phone} | {item.addressLine}</p>
                </div>
                <button className="text-sm text-red-600" onClick={() => setAddresses(accountService.removeAddress(item.id))}>
                  {t('publicAccount.actions.deleteAddress')}
                </button>
              </div>
            ))}
            {addresses.length === 0 && <p className="text-sm text-slate-500">{t('publicAccount.addressBook.empty')}</p>}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <AppInput placeholder={t('publicAccount.addressBook.labelPlaceholder')} value={addressForm.label} onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))} />
            <AppInput placeholder={t('publicAccount.addressBook.receiverPlaceholder')} value={addressForm.receiverName} onChange={(e) => setAddressForm((p) => ({ ...p, receiverName: e.target.value }))} />
            <AppInput placeholder={t('publicAccount.addressBook.phonePlaceholder')} value={addressForm.phone} onChange={(e) => setAddressForm((p) => ({ ...p, phone: e.target.value }))} />
            <AppInput placeholder={t('publicAccount.addressBook.addressPlaceholder')} value={addressForm.addressLine} onChange={(e) => setAddressForm((p) => ({ ...p, addressLine: e.target.value }))} />
          </div>
          <PublicActionButton
            className="mt-3 sm:w-auto"
            block={false}
            onClick={() => {
              if (!addressForm.label || !addressForm.receiverName || !addressForm.phone || !addressForm.addressLine) return;
              setAddresses(accountService.addAddress(addressForm));
              setAddressForm({ label: '', receiverName: '', phone: '', addressLine: '' });
            }}
          >
            {t('publicAccount.actions.addAddress')}
          </PublicActionButton>
        </AppCard>
        {message && <p className="text-sm text-emerald-700">{message}</p>}
      </div>
    </div>
  );
};

export default AccountPage;
