import type { i18n as I18nInstance } from 'i18next';

interface ImportMetaEnv {
  VITE_API_BASE_URL: string;
  VITE_USE_MOCK_CATALOG: string;
  VITE_API_AUTH_URL: string;
  VITE_API_ORG_URL: string;
  VITE_API_FINANCE_URL: string;
  VITE_SOCKET_FINANCE_URL: string;
  VITE_API_HRM_URL: string;
  [key: string]: any;
}

declare global {
  interface Window {
    env: ImportMetaEnv;
    sharedLanguage?: {
      current?: string;
    };
    i18next?: I18nInstance;
  }
}
// declarations.d.ts
declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.gif';
declare module '*.svg';
// Thêm các định dạng file ảnh khác nếu cần
declare module '@dabeng/react-orgchart';
