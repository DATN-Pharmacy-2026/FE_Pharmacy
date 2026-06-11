import type { AuthUser } from '@services/auth/auth.types';
import { createSafeId } from '@utils/runtime';

export interface UserAddress {
  id: string;
  label: string;
  receiverName: string;
  phone: string;
  addressLine: string;
  isDefault?: boolean;
}

const PROFILE_KEY = 'pharmacy_user_profile';
const ADDRESS_KEY = 'pharmacy_user_addresses';
const ORDER_OVERRIDE_KEY = 'pharmacy_user_order_override';

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
};

export const accountService = {
  getProfile(user?: AuthUser | null) {
    const saved = readJson<any>(PROFILE_KEY, null);
    return saved || {
      fullName: user?.name || user?.fullName || '',
      email: user?.email || '',
      phone: '',
      birthday: '',
      gender: '',
    };
  },
  saveProfile(profile: Record<string, string>) {
    writeJson(PROFILE_KEY, profile);
    return profile;
  },
  getAddresses() {
    return readJson<UserAddress[]>(ADDRESS_KEY, []);
  },
  saveAddresses(addresses: UserAddress[]) {
    writeJson(ADDRESS_KEY, addresses);
  },
  addAddress(address: Omit<UserAddress, 'id'>) {
    const current = this.getAddresses();
    const next = [...current, { ...address, id: createSafeId('address') }];
    this.saveAddresses(next);
    return next;
  },
  removeAddress(id: string) {
    const next = this.getAddresses().filter((item) => item.id !== id);
    this.saveAddresses(next);
    return next;
  },
  getOrderStatusOverride(orderId: string) {
    const map = readJson<Record<string, string>>(ORDER_OVERRIDE_KEY, {});
    return map[orderId] || '';
  },
  setOrderCancelled(orderId: string) {
    const map = readJson<Record<string, string>>(ORDER_OVERRIDE_KEY, {});
    map[orderId] = 'CANCELLED';
    writeJson(ORDER_OVERRIDE_KEY, map);
  },
};
