import React, { useEffect, useState } from 'react';
import { AppButton, AppCard, AppInput } from '@components/common';
import { useAuth } from '@hooks/useAuth';
import { accountService, type UserAddress } from '@services/public/account.service';
import { useSeo } from '@hooks/useSeo';
import AccountNav from '@components/public/AccountNav';

const AccountPage: React.FC = () => {
  useSeo('Tai khoan ca nhan | PharmPlus', 'Quan ly thong tin, dia chi va lich su mua hang.');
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
        <h1 className="text-2xl font-bold">Tai khoan cua toi</h1>

      <AppCard className="border-slate-200 shadow-none">
        <h2 className="text-lg font-semibold">Thong tin ca nhan</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <AppInput label="Ho va ten" value={profile.fullName || ''} onChange={(e) => setProfile((p: any) => ({ ...p, fullName: e.target.value }))} />
          <AppInput label="Email" value={profile.email || ''} onChange={(e) => setProfile((p: any) => ({ ...p, email: e.target.value }))} />
          <AppInput label="So dien thoai" value={profile.phone || ''} onChange={(e) => setProfile((p: any) => ({ ...p, phone: e.target.value }))} />
        </div>
        <AppButton className="mt-3" onClick={() => { accountService.saveProfile(profile); setMessage('Da cap nhat thong tin.'); }}>
          Luu thong tin
        </AppButton>
      </AppCard>

      <AppCard className="border-slate-200 shadow-none">
        <h2 className="text-lg font-semibold">So dia chi</h2>
        <div data-testid="address-book" className="mt-3 space-y-2">
          {addresses.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded border p-2">
              <div>
                <p className="font-medium">{item.label} - {item.receiverName}</p>
                <p className="text-sm text-slate-600">{item.phone} | {item.addressLine}</p>
              </div>
              <button className="text-sm text-red-600" onClick={() => setAddresses(accountService.removeAddress(item.id))}>Xoa</button>
            </div>
          ))}
          {addresses.length === 0 && <p className="text-sm text-slate-500">Chua co dia chi nao.</p>}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <AppInput placeholder="Nhan dia chi" value={addressForm.label} onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))} />
          <AppInput placeholder="Nguoi nhan" value={addressForm.receiverName} onChange={(e) => setAddressForm((p) => ({ ...p, receiverName: e.target.value }))} />
          <AppInput placeholder="So dien thoai" value={addressForm.phone} onChange={(e) => setAddressForm((p) => ({ ...p, phone: e.target.value }))} />
          <AppInput placeholder="Dia chi chi tiet" value={addressForm.addressLine} onChange={(e) => setAddressForm((p) => ({ ...p, addressLine: e.target.value }))} />
        </div>
        <AppButton className="mt-3" onClick={() => {
          if (!addressForm.label || !addressForm.receiverName || !addressForm.phone || !addressForm.addressLine) return;
          setAddresses(accountService.addAddress(addressForm));
          setAddressForm({ label: '', receiverName: '', phone: '', addressLine: '' });
        }}>
          Them dia chi
        </AppButton>
      </AppCard>
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      </div>
    </div>
  );
};

export default AccountPage;
