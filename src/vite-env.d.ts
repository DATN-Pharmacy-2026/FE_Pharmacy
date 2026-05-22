/// <reference types="vite/client" />
// src/env.d.ts
declare global {
  interface Window {
    env: {
      VITE_API_BASE_URL: string
      VITE_API_AUTH_URL: string
      VITE_API_ORG_URL: string
      VITE_API_FINANCE_URL: string
      VITE_SOCKET_FINANCE_URL: string
      VITE_API_HRM_URL: string
      VITE_API_DELIVERY_URL: string
    };
  }
}

export { };