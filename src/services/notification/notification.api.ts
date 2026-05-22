import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';

export interface NotificationEvent { id: string; title?: string; message?: string; type?: string; severity?: string; status?: string; readAt?: string; createdAt?: string; payload?: any; }
export interface NotificationPreference { id: string; eventType?: string; channel?: string; enabled?: boolean; userId?: string; }
export interface NotificationTemplate { id: string; code?: string; eventType?: string; channel?: string; locale?: string; enabled?: boolean; }

export const notificationEventApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.notification.notifications, { params });
    return unwrapPaginatedResponse<NotificationEvent>(res.data);
  },
  async markRead(id: string) {
    const res = await apiClient.patch(`${API_ENDPOINTS.notification.notifications}/${id}/read`);
    return unwrapResponse<any>(res.data);
  },
  async markAllRead(payload: any = {}) {
    const res = await apiClient.patch(`${API_ENDPOINTS.notification.notifications}/read-all`, payload);
    return unwrapResponse<any>(res.data);
  },
  async unreadCount(params: any = {}) {
    const res = await apiClient.get(`${API_ENDPOINTS.notification.notifications}/unread-count`, { params });
    return unwrapResponse<{ unread: number } & Record<string, any>>(res.data);
  },
  async detail(id: string) {
    const res = await apiClient.get(`${API_ENDPOINTS.notification.notifications}/${id}`);
    return unwrapResponse<NotificationEvent>(res.data);
  },
};

export const notificationPreferenceApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.notification.notificationPreferences, { params });
    return unwrapPaginatedResponse<NotificationPreference>(res.data);
  },
  async create(payload: any) {
    const res = await apiClient.post(API_ENDPOINTS.notification.notificationPreferences, payload);
    return unwrapResponse<NotificationPreference>(res.data);
  },
  async update(id: string, payload: any) {
    const res = await apiClient.patch(`${API_ENDPOINTS.notification.notificationPreferences}/${id}`, payload);
    return unwrapResponse<NotificationPreference>(res.data);
  },
  async remove(id: string) {
    const res = await apiClient.delete(`${API_ENDPOINTS.notification.notificationPreferences}/${id}`);
    return unwrapResponse<any>(res.data);
  },
  async resolve(payload: any) {
    const res = await apiClient.post(`${API_ENDPOINTS.notification.notificationPreferences}/resolve`, payload);
    return unwrapResponse<any>(res.data);
  },
};

export const notificationTemplateApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.notification.notificationTemplates, { params });
    return unwrapPaginatedResponse<NotificationTemplate>(res.data);
  },
  async create(payload: any) {
    const res = await apiClient.post(API_ENDPOINTS.notification.notificationTemplates, payload);
    return unwrapResponse<NotificationTemplate>(res.data);
  },
  async update(id: string, payload: any) {
    const res = await apiClient.patch(`${API_ENDPOINTS.notification.notificationTemplates}/${id}`, payload);
    return unwrapResponse<NotificationTemplate>(res.data);
  },
  async remove(id: string) {
    const res = await apiClient.delete(`${API_ENDPOINTS.notification.notificationTemplates}/${id}`);
    return unwrapResponse<any>(res.data);
  },
  async render(payload: any) {
    const res = await apiClient.post(`${API_ENDPOINTS.notification.notificationTemplates}/render`, payload);
    return unwrapResponse<any>(res.data);
  },
  async seedDefaults() {
    const res = await apiClient.post(`${API_ENDPOINTS.notification.notificationTemplates}/seed-defaults`);
    return unwrapResponse<any>(res.data);
  },
};
