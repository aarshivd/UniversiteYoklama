'use client';

import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '@/utils/constants';
import { getDashboardPath } from '@/utils/formatters';
import type {
  User,
  AuthTokens,
  AuthState,
  AuthContextValue,
  RegisterData,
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
  const login = useCallback(async (email: string, _password: string) => {
    dispatch({ type: 'AUTH_START' });

    try {
      // TODO: Replace with actual API call
      // const response = await authAPI.login({ email, password });

      // Mock implementation
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Mock data - replace with actual API response
      const user: User = {
        id: 1,
        email,
        firstName: 'Test',
        lastName: 'User',
        userType: 'Student',
        isEmailVerified: true,
        isActive: true,
        createdDate: new Date().toISOString(),
      };

      const tokens: AuthTokens = {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        expiresIn: 3600,
      };

      // Save to storage
      saveToStorage(user, tokens);

      // Update state
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user, tokens },
      });

      // Redirect to dashboard
      window.location.href = getDashboardPath(user.userType);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Giriş başarısız';
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw error;
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    clearStorage();
    dispatch({ type: 'LOGOUT' });

    // Redirect to login
    window.location.href = '/login';
  }, []);

  // Register
  const register = useCallback(async (_data: RegisterData) => {
    dispatch({ type: 'AUTH_START' });

    try {
      // TODO: Replace with actual API call
      // const response = await authAPI.register(data);

      // Mock implementation
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Mock success - in real implementation, might auto-login or require verification
      dispatch({ type: 'LOGOUT' });

      // Show success message (would use toast/notification)
      console.log('Kayıt başarılı! Lütfen giriş yapın.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Kayıt başarısız';
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      throw error;
    }
  }, []);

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

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
    register,
    refreshToken,
    updateUser,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
