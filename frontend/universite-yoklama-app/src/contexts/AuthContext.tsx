'use client';


import {
  createContext,
  useContext,
  useReducer,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, TOKEN_CONFIG, isDualRole } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';
import { authApi } from '@/services/api/authApi';
import { clearDPoPKeyPair } from '@/utils/dpopKeyStore';
import { clearStoredCapabilities } from '@/utils/credentialCapabilities';
import { getErrorMessage } from '@/types/api.types';
import { queryClient } from '@/lib/queryClient';
import type {

  User,
  AuthTokens,
  AuthState,
  AuthContextValue,
  LoginCredentials,
  LoginResponse,
  RegisterData,
  SendCodeResponse,
  VerifyEmailData,
  ForgotPasswordData,
  ResetPasswordData,
} from '@/types/auth.types';

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: { user: User; tokens: AuthTokens } }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'UPDATE_TOKENS'; payload: AuthTokens }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SHOW_SESSION_WARNING' }
  | { type: 'HIDE_SESSION_WARNING' }
  | { type: 'SYNC_AUTH_STATE'; payload: { user: User | null; tokens: AuthTokens | null } }
  | { type: 'SET_INTERFACE'; activeInterface: 'primary' | 'teacher' };

const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  sessionExpiryWarning: false,
  activeInterface: (sessionStorage.getItem('mtu_active_interface') as 'primary' | 'teacher') ?? 'primary',
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      };

    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        tokens: action.payload.tokens,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        sessionExpiryWarning: false,
      };

    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        tokens: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
        sessionExpiryWarning: false,
      };

    case 'LOGOUT':
      return {
        ...initialState,
        isLoading: false,
      };

    case 'UPDATE_USER':
      if (!state.user) return state;
      return {
        ...state,
        user: {
          ...state.user,
          ...action.payload,
        },
      };

    case 'UPDATE_TOKENS':
      return {
        ...state,
        tokens: action.payload,
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
        isLoading: false,
      };

    case 'SHOW_SESSION_WARNING':
      return {
        ...state,
        sessionExpiryWarning: true,
      };

    case 'HIDE_SESSION_WARNING':
      return {
        ...state,
        sessionExpiryWarning: false,
      };

    case 'SYNC_AUTH_STATE':
      if (action.payload.user && action.payload.tokens) {
        return {
          ...state,
          user: action.payload.user,
          tokens: action.payload.tokens,
          isAuthenticated: true,
          isLoading: false,
          sessionExpiryWarning: false,
        };
      }
      return {
        ...initialState,
        isLoading: false,
      };

    case 'SET_INTERFACE':
      sessionStorage.setItem('mtu_active_interface', action.activeInterface);
      return {
        ...state,
        activeInterface: action.activeInterface,
      };

    default:
      return state;
  }
}



function dispatchAuthEvent(eventType: 'AUTH_SUCCESS' | 'LOGOUT'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_EVENT, `${eventType}:${Date.now()}`);
  } catch (error) {
    console.error('[Auth] Error dispatching auth event:', error);
  }
}


function saveToStorage(user: User, tokens: AuthTokens): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);

    const expiresAt = Date.now() + TOKEN_CONFIG.INACTIVITY_TIMEOUT_MS;
    sessionStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(expiresAt));

    dispatchAuthEvent('AUTH_SUCCESS');
  } catch (error) {
    console.error('[Auth] Error saving to storage:', error);
  }
}


function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER);
    sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    dispatchAuthEvent('LOGOUT');
  } catch (error) {
    console.error('[Auth] Error clearing storage:', error);
  }
}


function loadFromStorage(): { user: User | null; tokens: AuthTokens | null } {
  try {
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);

    let accessToken = sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    let expiresAtStr = sessionStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    if (!accessToken) {
      const legacyToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const legacyExpires = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      if (legacyToken && legacyExpires) {
        sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, legacyToken);
        sessionStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, legacyExpires);
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
        accessToken = legacyToken;
        expiresAtStr = legacyExpires;
        console.log('[Auth] Token migrated from localStorage → sessionStorage (C1 hardening)');
      }
    }

    if (userStr && accessToken && expiresAtStr) {
      const expiresAt = Number(expiresAtStr);

      if (expiresAt > Date.now()) {
        const user = JSON.parse(userStr) as User;
        const tokens: AuthTokens = {
          accessToken,
          expiresIn: TOKEN_CONFIG.EXPIRY_SECONDS,
          expiresAt,
        };
        return { user, tokens };
      } else {
        console.log('[Auth] Token expired, clearing storage');
        sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        sessionStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      }
    }
  } catch (error) {
    console.error('[Auth] Error loading from storage:', error);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
  }

  return { user: null, tokens: null };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const [tokenVersionMismatch, setTokenVersionMismatch] = useState(false);
  const tokenVersionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigateRef = useRef<((path: string) => void) | null>(null);

  
  const setNavigate = useCallback((navigate: (path: string) => void) => {
  
    navigateRef.current = navigate;
  }, []);

  
  const navigateTo = useCallback((path: string) => {
  
    if (navigateRef.current) {
      navigateRef.current(path);
    } else {
      window.location.href = path;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { user, tokens } = loadFromStorage();

      if (user && tokens) {
        dispatch({
          type: 'AUTH_SUCCESS',
          payload: { user, tokens },
        });
        return;
      }

      const userStr = localStorage.getItem(STORAGE_KEYS.USER);
      if (userStr) {
        try {
          const { refreshSession } = await import('@/services/api/apiClient');
          const ok = await refreshSession();
          if (cancelled) return;

          if (ok) {
            const { user: u, tokens: t } = loadFromStorage();
            if (u && t) {
              dispatch({ type: 'AUTH_SUCCESS', payload: { user: u, tokens: t } });
              return;
            }
          }

          localStorage.removeItem(STORAGE_KEYS.USER);
        } catch {

        }
      }

      if (!cancelled) dispatch({ type: 'LOGOUT' });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
  
    const handleStorageChange = (event: StorageEvent) => {
  
      if (event.key === STORAGE_KEYS.AUTH_EVENT && event.newValue) {
        const [eventType] = event.newValue.split(':');

        if (eventType === 'LOGOUT') {
          queryClient.clear();
          dispatch({ type: 'LOGOUT' });
          navigateTo('/login');
        } else if (eventType === 'AUTH_SUCCESS') {
          queryClient.clear();
          const { user, tokens } = loadFromStorage();
          if (user && tokens) {
            dispatch({ type: 'SYNC_AUTH_STATE', payload: { user, tokens } });
          }
        }
      }

      if (event.key === STORAGE_KEYS.ACCESS_TOKEN && event.newValue === null) {
        dispatch({ type: 'LOGOUT' });
        navigateTo('/login');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [navigateTo]);

  useEffect(() => {
    const handleTokenVersionMismatch = () => {
      setTokenVersionMismatch(true);
      tokenVersionTimerRef.current = setTimeout(() => {
        queryClient.clear();
        dispatch({ type: 'LOGOUT' });
      }, 4000);
    };

    window.addEventListener('token-version-mismatch', handleTokenVersionMismatch);
    return () => {
      window.removeEventListener('token-version-mismatch', handleTokenVersionMismatch);
      if (tokenVersionTimerRef.current) clearTimeout(tokenVersionTimerRef.current);
    };
  }, []);

  useEffect(() => {

    const handleApiLogout = (event: Event) => {
  
      const customEvent = event as CustomEvent<{ reason: string }>;
      queryClient.clear();
      dispatch({ type: 'LOGOUT' });

      if (!window.location.pathname.includes('/login')) {
        navigateTo(`/login?reason=${customEvent.detail?.reason || 'session_expired'}`);
      }
    };

    window.addEventListener('auth:logout', handleApiLogout);
    return () => window.removeEventListener('auth:logout', handleApiLogout);
  }, [navigateTo]);

  const checkSessionExpiry = useCallback(() => {
  
    if (!state.isAuthenticated) return;

    const expiresAtStr = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
    if (!expiresAtStr) return;

    const expiresAt = Number(expiresAtStr);
    const now = Date.now();
    const timeUntilExpiry = expiresAt - now;

    if (timeUntilExpiry <= 0) {
      clearStorage();
      dispatch({ type: 'LOGOUT' });
      navigateTo('/login?reason=session_expired');
      return;
    }

    if (timeUntilExpiry <= TOKEN_CONFIG.WARNING_BEFORE_EXPIRY_MS && !state.sessionExpiryWarning) {
      if (state.tokens) {
        dispatch({ type: 'UPDATE_TOKENS', payload: { ...state.tokens, expiresAt } });
      }
      dispatch({ type: 'SHOW_SESSION_WARNING' });
    }
  }, [state.isAuthenticated, state.sessionExpiryWarning, state.tokens, navigateTo]);

  useEffect(() => {
  
    if (!state.isAuthenticated) return;

    checkSessionExpiry();

    const intervalId = setInterval(() => {
  
      checkSessionExpiry();
    }, TOKEN_CONFIG.CHECK_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [state.isAuthenticated, checkSessionExpiry]);


  
  const dismissSessionWarning = useCallback(() => {
  
    const newExpiresAt = Date.now() + TOKEN_CONFIG.INACTIVITY_TIMEOUT_MS;
    localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(newExpiresAt));
    dispatch({ type: 'HIDE_SESSION_WARNING' });
  }, []);

  
  const extendSession = useCallback(() => {
  
    const currentPath = window.location.pathname;
    localStorage.setItem(STORAGE_KEYS.LAST_ROUTE, currentPath);

    queryClient.clear();
    clearStorage();
    dispatch({ type: 'LOGOUT' });
    navigateTo('/login?session_expired=true');
  }, [navigateTo]);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResponse> => {
  
      clearStorage();
      queryClient.clear();
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.login(credentials);

        if (response.success && response.token && response.user) {
          const expiresAt = Date.now() + TOKEN_CONFIG.EXPIRY_SECONDS * 1000;
          const tokens: AuthTokens = {
            accessToken: response.token,
            expiresIn: TOKEN_CONFIG.EXPIRY_SECONDS,
            expiresAt,
          };

          saveToStorage(response.user, tokens);
          dispatch({ type: 'AUTH_SUCCESS', payload: { user: response.user, tokens } });

          if (response.forcePasswordChange) {
            navigateTo('/force-change-password');
            return response;
          }

          if (isDualRole(response.user.userType)) {
            const autoInterface = localStorage.getItem('mtu_auto_interface') as 'primary' | 'teacher' | null;
            if (autoInterface) {
              sessionStorage.setItem('mtu_active_interface', autoInterface);
              dispatch({ type: 'SET_INTERFACE', activeInterface: autoInterface });
              const path = autoInterface === 'teacher'
                ? '/teacher/dashboard'
                : getDashboardPath(response.user.userType);
              navigateTo(path);
            } else {
              sessionStorage.removeItem('mtu_active_interface');
              navigateTo('/select-interface');
            }
          } else {
            navigateTo(getDashboardPath(response.user.userType));
          }
        } else {
          dispatch({ type: 'CLEAR_ERROR' });
        }

        return response;
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Giriş başarısız');
        dispatch({ type: 'AUTH_FAILURE', payload: message });

        return {
          success: false,
          message,
        };
      }
    },
    [navigateTo]
  );

  const setAuthFromExternal = useCallback(
    (token: string, user: User) => {
  
      const expiresAt = Date.now() + TOKEN_CONFIG.EXPIRY_SECONDS * 1000;
      const tokens: AuthTokens = {
        accessToken: token,
        expiresIn: TOKEN_CONFIG.EXPIRY_SECONDS,
        expiresAt,
      };

      saveToStorage(user, tokens);
      dispatch({ type: 'AUTH_SUCCESS', payload: { user, tokens } });
    },
    []
  );

  const logout = useCallback(async (mode: 'keep' | 'forget' = 'keep') => {
    try {
      await authApi.logout(mode);
    } catch {

    }

    if (mode === 'forget') {
      try { await clearDPoPKeyPair(); } catch {  }
      try { clearStoredCapabilities(); } catch {  }
      try { localStorage.removeItem('mtu_device_fp'); } catch {  }
    }

    queryClient.clear();
    clearStorage();
    sessionStorage.removeItem('mtu_active_interface');
    dispatch({ type: 'LOGOUT' });
    navigateTo('/login');
  }, [navigateTo]);

  const register = useCallback(async (data: RegisterData): Promise<SendCodeResponse> => {
  
    dispatch({ type: 'AUTH_START' });

    try {
      const response = await authApi.sendRegistrationCode(data);
      dispatch({ type: 'CLEAR_ERROR' });
      return response;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Kayıt başarısız');
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw error;
    }
  }, []);

  const verifyEmail = useCallback(
    async (data: VerifyEmailData): Promise<LoginResponse> => {
  
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.verifyEmailAndRegister(data);
        dispatch({ type: 'CLEAR_ERROR' });
        return response;
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Doğrulama başarısız');
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  const forgotPassword = useCallback(async (data: ForgotPasswordData): Promise<SendCodeResponse> => {
  
    dispatch({ type: 'AUTH_START' });

    try {
      const response = await authApi.sendPasswordResetCode(data);
      dispatch({ type: 'CLEAR_ERROR' });
      return response;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'İstek başarısız');
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw error;
    }
  }, []);

  const verifyResetCode = useCallback(async (email: string, code: string): Promise<SendCodeResponse> => {
  
    try {
      const response = await authApi.verifyResetCode(email, code);
      return response;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Kod doğrulama başarısız');
      throw new Error(message);
    }
  }, []);

  const resetPassword = useCallback(
    async (data: ResetPasswordData): Promise<LoginResponse> => {
  
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.setNewPassword(data);
        dispatch({ type: 'CLEAR_ERROR' });
        return response;
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Şifre sıfırlama başarısız');
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  const updateUser = useCallback(
    (user: Partial<User>) => {
  
      dispatch({ type: 'UPDATE_USER', payload: user });

      if (state.user && state.tokens) {
        const updatedUser = { ...state.user, ...user };
        saveToStorage(updatedUser, state.tokens);
      }
    },
    [state.user, state.tokens]
  );

  const clearError = useCallback(() => {
  
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  
  const setActiveInterface = useCallback((mode: 'primary' | 'teacher') => {
  
    dispatch({ type: 'SET_INTERFACE', activeInterface: mode });
  }, []);

  const value: AuthContextValue = useMemo(
    () => ({
      ...state,
      login,
      logout,
      register,
      verifyEmail,
      forgotPassword,
      verifyResetCode,
      resetPassword,
      updateUser,
      clearError,
      dismissSessionWarning,
      extendSession,
      setAuthFromExternal,
      setNavigate,
      setActiveInterface,
      tokenVersionMismatch,
    }),
    [
      state,
      login,
      logout,
      register,
      verifyEmail,
      forgotPassword,
      verifyResetCode,
      resetPassword,
      updateUser,
      clearError,
      dismissSessionWarning,
      extendSession,
      setAuthFromExternal,
      setNavigate,
      setActiveInterface,
      tokenVersionMismatch,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

