import type { AuthUser } from '@services/auth/auth.types';
import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';

export interface UserAddress {
  id: string;
  label: string;
  receiverName: string;
  phone: string;
  addressLine: string;
  provinceCode?: string;
  provinceName?: string;
  districtCode?: string;
  districtName?: string;
  wardCode?: string;
  wardName?: string;
  note?: string;
  isDefault?: boolean;
}

export const accountService = {
  async getProfile() {
    const res = await apiClient.get(`${API_ENDPOINTS.identity.users}/me`);
    return res.data;
  },

  async saveProfile(profile: any) {
    const res = await apiClient.put(`${API_ENDPOINTS.identity.users}/me/profile`, profile);
    return res.data;
  },

  async getAddresses() {
    const res = await apiClient.get<UserAddress[]>(`${API_ENDPOINTS.identity.users}/me/addresses`);
    return res.data;
  },

  async createAddress(address: Omit<UserAddress, 'id'>) {
    const res = await apiClient.post<UserAddress>(`${API_ENDPOINTS.identity.users}/me/addresses`, address);
    return res.data;
  },

  async updateAddress(id: string, address: Partial<UserAddress>) {
    const res = await apiClient.put<UserAddress>(`${API_ENDPOINTS.identity.users}/me/addresses/${id}`, address);
    return res.data;
  },

  async removeAddress(id: string) {
    const res = await apiClient.delete(`${API_ENDPOINTS.identity.users}/me/addresses/${id}`);
    return res.data;
  },

  async setDefaultAddress(id: string) {
    const res = await apiClient.patch(`${API_ENDPOINTS.identity.users}/me/addresses/${id}/default`);
    return res.data;
  },

  getOrderStatusOverride(orderId: string) {
    // Keep this unchanged to not break current mock logic for orders 
    try {
      const map = JSON.parse(localStorage.getItem('pharmacy_user_order_override') || '{}');
      return map[orderId] || '';
    } catch {
      return '';
    }
  },

  setOrderCancelled(orderId: string) {
    try {
      const map = JSON.parse(localStorage.getItem('pharmacy_user_order_override') || '{}');
      map[orderId] = 'CANCELLED';
      localStorage.setItem('pharmacy_user_order_override', JSON.stringify(map));
    } catch {}
  },
};
