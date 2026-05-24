import React, { useEffect, useState } from 'react';
import { AppCard, AppInput } from '@components/common';
import { useAuth } from '@hooks/useAuth';
import { accountService, type UserAddress } from '@services/public/account.service';
import { useSeo } from '@hooks/useSeo';
import AccountNav from '@components/public/AccountNav';
import PublicActionButton from '@components/public/PublicActionButton';
import { useTranslation } from 'react-i18next';

const AccountPage: React.FC = () => {
  const { t } = useTranslation('public');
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

  useEffect(() => {
    setAddresses(accountService.getAddresses());
  }, []);

  return (
    <div data-testid="account-page" className="public-account-layout">
      <AccountNav />
      <div className="public-account-content space-y-4">
        <h1 className="text-2xl font-bold">{t('publicAccount.myAccount')}</h1>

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
