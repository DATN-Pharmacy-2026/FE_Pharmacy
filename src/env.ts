import { getRuntimeEnv } from '@utils/runtime';

// Expose environment variables for Module Federation
export const env = {
  VITE_API_BASE_URL: getRuntimeEnv(
    'VITE_API_BASE_URL',
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  ),
};

export default env;
