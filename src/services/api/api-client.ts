import axios, { AxiosInstance, AxiosError } from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '@utils/storage';
import { API_ENDPOINTS } from './api-endpoints';
import { unwrapResponse } from './response-normalizer';
import { getRuntimeEnv } from '@utils/runtime';

const RAW_API_BASE_URL = getRuntimeEnv(
  'VITE_API_BASE_URL',
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
).replace(/\/+$/, '');
const API_BASE_URL = RAW_API_BASE_URL.endsWith('/api') ? RAW_API_BASE_URL : `${RAW_API_BASE_URL}/api`;

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const createRequestId = (): string => {
  try {
    return uuidv4();
  } catch {
    return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
};

const isPublicPath = () => {
  const path = window.location.pathname || '/';
  return !path.startsWith('/admin') && !path.startsWith('/pos');
};

const getPublicBranchId = () =>
  localStorage.getItem('pharmacy_public_pickup_branch_id') ||
  localStorage.getItem('pharmacy_public_branch_id');

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const SCOPE_PARAM_KEYS = new Set(['branchId', 'warehouseId', 'sourceWarehouseId', 'targetWarehouseId']);
const isScopeId = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

const logInvalidScopeValue = (channel: 'header' | 'query', key: string, value: unknown) => {
  if (import.meta.env.DEV) {
    console.warn(`[scope-sanitize] dropped invalid ${channel} ${key}:`, value);
  }
};

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Add x-request-id
    config.headers['x-request-id'] = createRequestId();

    // Attach Authorization header from storage
    const token = storage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach Branch/Warehouse Context headers
    const branchId = storage.getSelectedBranchId() || getPublicBranchId();
    const warehouseId = storage.getSelectedWarehouseId();
    if (isScopeId(branchId)) {
      config.headers['x-branch-id'] = branchId;
    } else if (branchId) {
      logInvalidScopeValue('header', 'x-branch-id', branchId);
    }
    if (isScopeId(warehouseId) && !isPublicPath()) {
      config.headers['x-warehouse-id'] = warehouseId;
    } else if (warehouseId && !isPublicPath()) {
      logInvalidScopeValue('header', 'x-warehouse-id', warehouseId);
    }

    if (config.params && typeof config.params === 'object') {
      const nextParams = { ...(config.params as Record<string, unknown>) };
      for (const [key, value] of Object.entries(nextParams)) {
        if (!SCOPE_PARAM_KEYS.has(key)) continue;
        if (value === undefined || value === null || value === '') {
          delete nextParams[key];
          continue;
        }
        if (!isScopeId(value)) {
          logInvalidScopeValue('query', key, value);
          delete nextParams[key];
        }
      }
      config.params = nextParams;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // Handle standard error shape from Gateway
    const data = error.response?.data as any;
    const message = data?.message || 'An unexpected error occurred';

    // If 401 and not a login/refresh request, try to refresh token
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== API_ENDPOINTS.auth.login &&
      originalRequest.url !== API_ENDPOINTS.auth.refresh
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = storage.getRefreshToken();
      if (!refreshToken) {
        isRefreshing = false;
        storage.clearAuth();
        // Use a window event or store action to handle redirect instead of window.location
        window.dispatchEvent(new Event('auth:unauthorized'));
        return Promise.reject(error);
      }

      try {
        const { data: tokenResponse } = await axios.post(`${API_BASE_URL}${API_ENDPOINTS.auth.refresh}`, {
          refreshToken,
        });

        const normalized = unwrapResponse<{ accessToken: string; refreshToken: string }>(tokenResponse);
        const { accessToken, refreshToken: newRefreshToken } = normalized;
        storage.setAccessToken(accessToken);
        storage.setRefreshToken(newRefreshToken);

        apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);
        isRefreshing = false;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        storage.clearAuth();
        window.dispatchEvent(new Event('auth:unauthorized'));
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
