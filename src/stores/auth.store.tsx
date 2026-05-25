import React, { createContext, useReducer, useEffect, useCallback, ReactNode } from 'react';
import { AuthUser, LoginRequest } from '@services/auth/auth.types';
import { authService } from '@services/auth/auth.service';
import { storage } from '@utils/storage';
import { hasAllPermissions, hasAnyPermission, hasPermission, hasRole } from '@utils/permission';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: AuthUser }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; payload: boolean };

interface AuthContextType extends AuthState {
  login: (credentials: LoginRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
  loadMe: () => Promise<void>;
  clearError: () => void;
  isLoadingCurrentUser: boolean;
  hasPermission: (permission: string) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasRole: (roleCode: string) => boolean;
  canAccessAdmin: () => boolean;
  canAccessPos: () => boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, isLoading: true, error: null };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...initialState,
        isLoading: false,
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const normalizeAuthErrorMessage = (error: any): string => {
    const raw = error?.response?.data?.message;
    const firstMessage = Array.isArray(raw) ? raw[0] : raw;
    if (typeof firstMessage !== 'string' || !firstMessage.trim()) {
      return 'Invalid username or password';
    }

    const lower = firstMessage.toLowerCase();
    if (lower.includes('password must be longer than or equal to 6')) {
      return 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    return firstMessage;
  };

  const loadMe = useCallback(async () => {
    const token = storage.getAccessToken();
    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    try {
      dispatch({ type: 'AUTH_START' });
      const user = await authService.me();
      dispatch({ type: 'AUTH_SUCCESS', payload: user });
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        storage.clearAuth();
      }
      dispatch({ type: 'AUTH_FAILURE', payload: error.response?.data?.message || 'Session expired' });
      storage.clearAuth();
    }
  }, []);

  const login = async (credentials: LoginRequest): Promise<AuthUser> => {
    try {
      dispatch({ type: 'AUTH_START' });
      const response = await authService.login(credentials);
      
      storage.setAccessToken(response.accessToken);
      storage.setRefreshToken(response.refreshToken);
      
      dispatch({ type: 'AUTH_SUCCESS', payload: response.user });
      return response.user;
    } catch (error: any) {
      const message = normalizeAuthErrorMessage(error);
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      storage.clearAuth();
      dispatch({ type: 'LOGOUT' });
    }
  };

  const clearError = () => {
    if (state.error) {
      dispatch({ type: 'AUTH_FAILURE', payload: '' }); // Or another action to clear error
    }
  };

  // Listen for unauthorized events from axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      dispatch({ type: 'LOGOUT' });
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  // Initial load
  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const hasPermissionFn = (permission: string) => hasPermission(state.user, permission);
  const hasAllPermissionsFn = (permissions: string[]) => hasAllPermissions(state.user, permissions);
  const hasAnyPermissionsFn = (permissions: string[]) => hasAnyPermission(state.user, permissions);
  const hasRoleFn = (roleCode: string) => hasRole(state.user, roleCode);
  const canAccessAdminFn = () =>
    Boolean(state.user?.access?.canAccessAdmin) || hasPermissionFn('admin.access');
  const canAccessPosFn = () =>
    Boolean(state.user?.access?.canAccessPos) || hasPermissionFn('pos.access');

  return (
    <AuthContext.Provider value={{
      ...state,
      login,
      logout,
      loadMe,
      clearError,
      isLoadingCurrentUser: state.isLoading,
      hasPermission: hasPermissionFn,
      hasAllPermissions: hasAllPermissionsFn,
      hasAnyPermission: hasAnyPermissionsFn,
      hasRole: hasRoleFn,
      canAccessAdmin: canAccessAdminFn,
      canAccessPos: canAccessPosFn,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
