'use client';


import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, TOKEN_CONFIG, isDualRole } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';
import { authApi } from '@/services/api/authApi';
// DPoP key pair kalıcı — cihaz tanıma için silinmez (clearDPoPKeyPair kullanılmıyor)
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

// ============================================================================
// AUTH ACTIONS
// ============================================================================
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

// ============================================================================
// INITIAL STATE
// ============================================================================
const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  sessionExpiryWarning: false,
  activeInterface: (sessionStorage.getItem('mtu_active_interface') as 'primary' | 'teacher') ?? 'primary',
};

// ============================================================================
// REDUCER
// ============================================================================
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

// ============================================================================
// STORAGE HELPERS
// ============================================================================

/**
 * Cross-tab sync için auth event dispatch
 */
function dispatchAuthEvent(eventType: 'AUTH_SUCCESS' | 'LOGOUT'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_EVENT, `${eventType}:${Date.now()}`);
  } catch (error) {
    console.error('[Auth] Error dispatching auth event:', error);
  }
}

/**
 * User ve token bilgilerini localStorage'a kaydet
 */
function saveToStorage(user: User, tokens: AuthTokens): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);

    // İnaktivite tabanlı expiry: login'de 15 dk sonra expire olacak şekilde ayarla
    // Activity tracking (DashboardLayout) her etkileşimde bu değeri yeniler
    const expiresAt = Date.now() + TOKEN_CONFIG.INACTIVITY_TIMEOUT_MS;
    localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(expiresAt));

    // Cross-tab sync için event dispatch
    dispatchAuthEvent('AUTH_SUCCESS');
  } catch (error) {
    console.error('[Auth] Error saving to storage:', error);
  }
}

/**
 * localStorage'dan auth verilerini temizle
 */
function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    // Cross-tab sync için event dispatch
    dispatchAuthEvent('LOGOUT');
  } catch (error) {
    console.error('[Auth] Error clearing storage:', error);
  }
}

/**
 * localStorage'dan auth verilerini yükle
 */
function loadFromStorage(): { user: User | null; tokens: AuthTokens | null } {
  try {
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);
    const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const expiresAtStr = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);

    if (userStr && accessToken && expiresAtStr) {
      const expiresAt = Number(expiresAtStr);

      // Token hala geçerli mi kontrol et
      if (expiresAt > Date.now()) {
        const user = JSON.parse(userStr) as User;
        const tokens: AuthTokens = {
          accessToken,
          expiresIn: TOKEN_CONFIG.EXPIRY_SECONDS,
          expiresAt,
        };
        return { user, tokens };
      } else {
        // Token süresi dolmuş, storage'ı temizle
        console.log('[Auth] Token expired, clearing storage');
        localStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      }
    }
  } catch (error) {
    console.error('[Auth] Error loading from storage:', error);
    // Hata durumunda storage'ı temizle
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
  }

  return { user: null, tokens: null };
}

// ============================================================================
// CONTEXT
// ============================================================================
const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// ============================================================================
// PROVIDER
// ============================================================================
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Navigation bridge - React Router entegrasyonu için
  const navigateRef = useRef<((path: string) => void) | null>(null);

  /**
   * Navigation fonksiyonunu ayarla (AuthNavigationBridge tarafından çağrılır)
   */
  const setNavigate = useCallback((navigate: (path: string) => void) => {
  
    navigateRef.current = navigate;
  }, []);

  /**
   * Yönlendirme yap - React Router varsa onu kullan, yoksa fallback
   */
  const navigateTo = useCallback((path: string) => {
  
    if (navigateRef.current) {
      navigateRef.current(path);
    } else {
      // Fallback - React Router henüz hazır değilse
      window.location.href = path;
    }
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // Initialize auth state from storage
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
  
    const { user, tokens } = loadFromStorage();

    if (user && tokens) {
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user, tokens },
      });
    } else {
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // Multi-tab session synchronization
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
  
    const handleStorageChange = (event: StorageEvent) => {
  
      // Auth event değişikliği (başka sekmeden)
      if (event.key === STORAGE_KEYS.AUTH_EVENT && event.newValue) {
        const [eventType] = event.newValue.split(':');

        if (eventType === 'LOGOUT') {
          // Başka sekme logout oldu
          queryClient.clear();
          dispatch({ type: 'LOGOUT' });
          navigateTo('/login');
        } else if (eventType === 'AUTH_SUCCESS') {
          // Başka sekme login oldu - eski cache'i temizle ve state'i güncelle
          queryClient.clear();
          const { user, tokens } = loadFromStorage();
          if (user && tokens) {
            dispatch({ type: 'SYNC_AUTH_STATE', payload: { user, tokens } });
          }
        }
      }

      // Doğrudan token kaldırılması
      if (event.key === STORAGE_KEYS.ACCESS_TOKEN && event.newValue === null) {
        dispatch({ type: 'LOGOUT' });
        navigateTo('/login');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [navigateTo]);

  // ──────────────────────────────────────────────────────────────────────────
  // API Client logout event handler
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
  
    const handleApiLogout = (event: Event) => {
  
      const customEvent = event as CustomEvent<{ reason: string }>;
      queryClient.clear();
      dispatch({ type: 'LOGOUT' });

      // Login sayfasında değilsek yönlendir
      if (!window.location.pathname.includes('/login')) {
        navigateTo(`/login?reason=${customEvent.detail?.reason || 'session_expired'}`);
      }
    };

    window.addEventListener('auth:logout', handleApiLogout);
    return () => window.removeEventListener('auth:logout', handleApiLogout);
  }, [navigateTo]);

  // ──────────────────────────────────────────────────────────────────────────
  // Session expiry check
  // ──────────────────────────────────────────────────────────────────────────
  const checkSessionExpiry = useCallback(() => {
  
    if (!state.isAuthenticated) return;

    // localStorage'dan güncel expiry oku (activity tracking ile güncelleniyor)
    const expiresAtStr = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
    if (!expiresAtStr) return;

    const expiresAt = Number(expiresAtStr);
    const now = Date.now();
    const timeUntilExpiry = expiresAt - now;

    // Token süresi dolmuş
    if (timeUntilExpiry <= 0) {
      clearStorage();
      dispatch({ type: 'LOGOUT' });
      navigateTo('/login?reason=session_expired');
      return;
    }

    // Uyarı zamanı geldiyse ve henüz gösterilmediyse
    if (timeUntilExpiry <= TOKEN_CONFIG.WARNING_BEFORE_EXPIRY_MS && !state.sessionExpiryWarning) {
      // Modal countdown için state'teki tokens'ı güncelle
      if (state.tokens) {
        dispatch({ type: 'UPDATE_TOKENS', payload: { ...state.tokens, expiresAt } });
      }
      dispatch({ type: 'SHOW_SESSION_WARNING' });
    }
  }, [state.isAuthenticated, state.sessionExpiryWarning, state.tokens, navigateTo]);

  // Session expiry timer
  useEffect(() => {
  
    if (!state.isAuthenticated) return;

    // İlk kontrol
    checkSessionExpiry();

    // Periyodik kontrol
    const intervalId = setInterval(() => {
  
      checkSessionExpiry();
    }, TOKEN_CONFIG.CHECK_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [state.isAuthenticated, checkSessionExpiry]);

  // ──────────────────────────────────────────────────────────────────────────
  // Session warning actions
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Session uyarısını kapat ve süreyi yenile (kullanıcı çalışmaya devam edebilir)
   */
  const dismissSessionWarning = useCallback(() => {
  
    // Kullanıcı aktif - inactivity timeout'u sıfırla
    const newExpiresAt = Date.now() + TOKEN_CONFIG.INACTIVITY_TIMEOUT_MS;
    localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(newExpiresAt));
    dispatch({ type: 'HIDE_SESSION_WARNING' });
  }, []);

  /**
   * Session'ı uzat - Backend refresh token desteklemediği için yeniden giriş gerekli
   */
  const extendSession = useCallback(() => {
  
    // Mevcut route'u kaydet
    const currentPath = window.location.pathname;
    localStorage.setItem(STORAGE_KEYS.LAST_ROUTE, currentPath);

    // Auth'u temizle ve login'e yönlendir
    queryClient.clear();
    clearStorage();
    dispatch({ type: 'LOGOUT' });
    navigateTo('/login?session_expired=true');
  }, [navigateTo]);

  // ──────────────────────────────────────────────────────────────────────────
  // LOGIN
  // ──────────────────────────────────────────────────────────────────────────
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

          // ForcePasswordChange: Seed kullanıcılar ilk girişte şifre değiştirmeli
          if (response.forcePasswordChange) {
            navigateTo('/force-change-password');
            return response;
          }

          // Dual-role kullanıcılar → otomatik tercih varsa direkt geç, yoksa seçim sayfası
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
          // Token yok — WebAuthn gerekli veya kısmi başarı
          // isLoading'i sıfırla, LoginPage kendi akışını yönetecek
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

  // ──────────────────────────────────────────────────────────────────────────
  // SET AUTH FROM EXTERNAL (WebAuthn login gibi harici kaynaktan)
  // ──────────────────────────────────────────────────────────────────────────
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

  // ──────────────────────────────────────────────────────────────────────────
  // LOGOUT
  // ──────────────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
  
    queryClient.clear();
    clearStorage();
    sessionStorage.removeItem('mtu_active_interface');
    // DPoP key pair kalıcı — cihaz kimlik doğrulaması için aynı thumbprint gerekli
    // Forward secrecy yerine: JWT expiry + TokenVersion + DPoP proof-of-possession
    dispatch({ type: 'LOGOUT' });
    navigateTo('/login');
  }, [navigateTo]);

  // ──────────────────────────────────────────────────────────────────────────
  // REGISTER - Step 1: Send verification code
  // ──────────────────────────────────────────────────────────────────────────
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

  // ──────────────────────────────────────────────────────────────────────────
  // VERIFY EMAIL - Step 2: Complete registration
  // ──────────────────────────────────────────────────────────────────────────
  const verifyEmail = useCallback(
    async (data: VerifyEmailData): Promise<LoginResponse> => {
  
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.verifyEmailAndRegister(data);
        dispatch({ type: 'CLEAR_ERROR' });
        // Not auto-logging in — user must login manually for WebAuthn device registration
        return response;
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Doğrulama başarısız');
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // ──────────────────────────────────────────────────────────────────────────
  // FORGOT PASSWORD
  // ──────────────────────────────────────────────────────────────────────────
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

  // ──────────────────────────────────────────────────────────────────────────
  // VERIFY RESET CODE
  // ──────────────────────────────────────────────────────────────────────────
  const verifyResetCode = useCallback(async (email: string, code: string): Promise<SendCodeResponse> => {
  
    try {
      const response = await authApi.verifyResetCode(email, code);
      return response;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Kod doğrulama başarısız');
      throw new Error(message);
    }
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // RESET PASSWORD
  // ──────────────────────────────────────────────────────────────────────────
  const resetPassword = useCallback(
    async (data: ResetPasswordData): Promise<LoginResponse> => {
  
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.setNewPassword(data);
        dispatch({ type: 'CLEAR_ERROR' });
        // Not auto-logging in — user must login manually
        return response;
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Şifre sıfırlama başarısız');
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // ──────────────────────────────────────────────────────────────────────────
  // UPDATE USER
  // ──────────────────────────────────────────────────────────────────────────
  const updateUser = useCallback(
    (user: Partial<User>) => {
  
      dispatch({ type: 'UPDATE_USER', payload: user });

      // Storage'ı güncelle
      if (state.user && state.tokens) {
        const updatedUser = { ...state.user, ...user };
        saveToStorage(updatedUser, state.tokens);
      }
    },
    [state.user, state.tokens]
  );

  // ──────────────────────────────────────────────────────────────────────────
  // CLEAR ERROR
  // ──────────────────────────────────────────────────────────────────────────
  const clearError = useCallback(() => {
  
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  /**
   * Aktif arayüzü değiştir (dual-role kullanıcılar için)
   */
  const setActiveInterface = useCallback((mode: 'primary' | 'teacher') => {
  
    dispatch({ type: 'SET_INTERFACE', activeInterface: mode });
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // CONTEXT VALUE
  // ──────────────────────────────────────────────────────────────────────────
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
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
