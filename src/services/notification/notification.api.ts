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
};

export const notificationPreferenceApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.notification.notificationPreferences, { params });
    return unwrapPaginatedResponse<NotificationPreference>(res.data);
  },
};

export const notificationTemplateApi = {
  async list(params: any = {}) {
    const res = await apiClient.get(API_ENDPOINTS.notification.notificationTemplates, { params });
    return unwrapPaginatedResponse<NotificationTemplate>(res.data);
  },
};
