'use client';

import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';
import { authApi } from '@/services/api/authApi';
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
  | { type: 'CLEAR_ERROR' };

// ============================================================================
// INITIAL STATE
// ============================================================================
const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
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
      };

    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        tokens: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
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
      };

    default:
      return state;
  }
}

// ============================================================================
// STORAGE HELPERS
// ============================================================================
function saveToStorage(user: User, tokens: AuthTokens): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
  } catch (error) {
    console.error('Error saving to storage:', error);
  }
}

function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  } catch (error) {
    console.error('Error clearing storage:', error);
  }
}

function loadFromStorage(): { user: User | null; tokens: AuthTokens | null } {
  try {
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);
    const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    if (userStr && accessToken && refreshToken) {
      const user = JSON.parse(userStr) as User;
      const tokens: AuthTokens = {
        accessToken,
        refreshToken,
        expiresIn: 3600, // Default 1 hour
      };
      return { user, tokens };
    }
  } catch (error) {
    console.error('Error loading from storage:', error);
    clearStorage();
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

  // Initialize auth state from storage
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

  // Login
  const login = useCallback(async (credentials: LoginCredentials): Promise<LoginResponse> => {
    dispatch({ type: 'AUTH_START' });

    try {
      const response = await authApi.login(credentials);

      if (response.success && response.token && response.user) {
        const tokens: AuthTokens = {
          accessToken: response.token,
          refreshToken: response.token, // Backend tek token dönüyor
          expiresIn: 3600,
        };

        saveToStorage(response.user, tokens);
        dispatch({ type: 'AUTH_SUCCESS', payload: { user: response.user, tokens } });

        // Role-based redirect
        const dashboardPath = getDashboardPath(response.user.userType);
        window.location.href = dashboardPath;
      }

      return response;
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Giriş başarısız';
      dispatch({ type: 'AUTH_FAILURE', payload: message });

      // Device error için özel response dön
      if ((error as { isDeviceMismatch?: boolean }).isDeviceMismatch) {
        return {
          success: false,
          message,
          errorCode: 'DEVICE_MISMATCH' as const,
          deviceChangeAllowed: (error as { deviceChangeAllowed?: boolean }).deviceChangeAllowed,
        };
      }

      return {
        success: false,
        message,
        errorCode: (error as { response?: { data?: { errorCode?: string } } })?.response?.data
          ?.errorCode as 'DEVICE_REQUIRED' | 'NO_ACTIVE_DEVICE' | undefined,
      };
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    clearStorage();
    dispatch({ type: 'LOGOUT' });

    // Redirect to login
    window.location.href = '/login';
  }, []);

  // Register - Step 1: Send verification code
  const register = useCallback(
    async (data: RegisterData): Promise<SendCodeResponse> => {
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.sendRegistrationCode(data);
        dispatch({ type: 'CLEAR_ERROR' });
        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Kayıt başarısız';
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // Verify Email - Step 2: Complete registration
  const verifyEmail = useCallback(
    async (data: VerifyEmailData): Promise<LoginResponse> => {
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.verifyEmailAndRegister(data);

        if (response.success && response.token && response.user) {
          const tokens: AuthTokens = {
            accessToken: response.token,
            refreshToken: response.token,
            expiresIn: 3600,
          };

          saveToStorage(response.user, tokens);
          dispatch({ type: 'AUTH_SUCCESS', payload: { user: response.user, tokens } });

          // Role-based redirect
          const dashboardPath = getDashboardPath(response.user.userType);
          window.location.href = dashboardPath;
        }

        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Doğrulama başarısız';
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // Forgot Password
  const forgotPassword = useCallback(
    async (data: ForgotPasswordData): Promise<SendCodeResponse> => {
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.sendPasswordResetCode(data);
        dispatch({ type: 'CLEAR_ERROR' });
        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'İstek başarısız';
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // Verify Reset Code
  const verifyResetCode = useCallback(async (email: string, code: string): Promise<SendCodeResponse> => {
    try {
      const response = await authApi.verifyResetCode(email, code);
      return response;
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Kod doğrulama başarısız';
      throw new Error(message);
    }
  }, []);

  // Reset Password
  const resetPassword = useCallback(
    async (data: ResetPasswordData): Promise<LoginResponse> => {
      dispatch({ type: 'AUTH_START' });

      try {
        const response = await authApi.setNewPassword(data);

        if (response.success && response.token && response.user) {
          const tokens: AuthTokens = {
            accessToken: response.token,
            refreshToken: response.token,
            expiresIn: 3600,
          };

          saveToStorage(response.user, tokens);
          dispatch({ type: 'AUTH_SUCCESS', payload: { user: response.user, tokens } });
        }

        return response;
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Şifre sıfırlama başarısız';
        dispatch({ type: 'AUTH_FAILURE', payload: message });
        throw error;
      }
    },
    []
  );

  // Refresh token
  const refreshToken = useCallback(async () => {
    if (!state.tokens?.refreshToken) {
      logout();
      return;
    }

    try {
      // TODO: Replace with actual API call
      // const response = await authAPI.refreshToken(state.tokens.refreshToken);

      // Mock implementation
      await new Promise((resolve) => setTimeout(resolve, 500));

      const newTokens: AuthTokens = {
        accessToken: 'new-mock-access-token',
        refreshToken: state.tokens.refreshToken,
        expiresIn: 3600,
      };

      // Update storage
      if (state.user) {
        saveToStorage(state.user, newTokens);
      }

      // Update state
      dispatch({
        type: 'UPDATE_TOKENS',
        payload: newTokens,
      });
    } catch (error) {
      console.error('Token refresh failed:', error);
      logout();
    }
  }, [state.tokens, state.user, logout]);

  // Update user
  const updateUser = useCallback(
    (user: Partial<User>) => {
      dispatch({ type: 'UPDATE_USER', payload: user });

      // Update storage
      if (state.user && state.tokens) {
        const updatedUser = { ...state.user, ...user };
        saveToStorage(updatedUser, state.tokens);
      }
    },
    [state.user, state.tokens]
  );

  // Clear error
  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  // Auto refresh token before expiry
  useEffect(() => {
    if (!state.isAuthenticated || !state.tokens) return;

    const expiresIn = state.tokens.expiresIn * 1000; // Convert to ms
    const refreshBuffer = 5 * 60 * 1000; // Refresh 5 minutes before expiry
    const refreshTime = expiresIn - refreshBuffer;

    const timer = setTimeout(() => {
      refreshToken();
    }, refreshTime);

    return () => clearTimeout(timer);
  }, [state.isAuthenticated, state.tokens, refreshToken]);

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
      refreshToken,
      updateUser,
      clearError,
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
      refreshToken,
      updateUser,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
