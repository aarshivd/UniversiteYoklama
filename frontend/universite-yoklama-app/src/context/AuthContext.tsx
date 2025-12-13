import {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { authAPI } from '@/utils/api';
import type { User } from '@/types';

// =============================================
// TİP TANIMLARI
// =============================================

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

// =============================================
// CONTEXT OLUŞTURMA
// =============================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// =============================================
// YARDIMCI FONKSİYONLAR
// =============================================

const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
} as const;

const saveToStorage = (token: string, user: User): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    // Fallback to sessionStorage
    sessionStorage.setItem(STORAGE_KEYS.TOKEN, token);
    sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  } catch (error) {
    console.error('Storage write error:', error);
  }
};

const clearStorage = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
  } catch (error) {
    console.error('Storage clear error:', error);
  }
};

const getStoredAuth = (): { token: string | null; user: User | null } => {
  try {
    // Try localStorage first
    let token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    let userStr = localStorage.getItem(STORAGE_KEYS.USER);

    // Fallback to sessionStorage
    if (!token || !userStr) {
      token = sessionStorage.getItem(STORAGE_KEYS.TOKEN);
      userStr = sessionStorage.getItem(STORAGE_KEYS.USER);

      // If found in session, restore to local
      if (token && userStr) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, token);
        localStorage.setItem(STORAGE_KEYS.USER, userStr);
      }
    }

    if (token && userStr) {
      const user = JSON.parse(userStr) as User;
      return { token, user };
    }
  } catch (error) {
    console.error('Storage read error:', error);
    clearStorage();
  }

  return { token: null, user: null };
};

// =============================================
// CUSTOM HOOK
// =============================================

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// =============================================
// PROVIDER COMPONENT
// =============================================

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initial auth check
  useEffect(() => {
    const initializeAuth = (): void => {
      const { user: storedUser } = getStoredAuth();

      if (storedUser) {
        setUser(storedUser);
      }

      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Login function
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    try {
      const response = await authAPI.login({ email, password });

      if (!response.success) {
        throw new Error(response.message || 'Giriş başarısız');
      }

      if (!response.token || !response.user) {
        throw new Error('Geçersiz sunucu yanıtı');
      }

      // Save to storage
      saveToStorage(response.token, response.user);

      // Update state
      setUser(response.user);
    } catch (error) {
      clearStorage();
      setUser(null);
      throw error;
    }
  }, []);

  // Logout function
  const logout = useCallback((): void => {
    clearStorage();
    setUser(null);

    // Redirect to login
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, []);

  // Update user function
  const updateUser = useCallback((updatedUser: User): void => {
    setUser(updatedUser);
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      saveToStorage(token, updatedUser);
    }
  }, []);

  // Memoized context value
  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      loading,
      login,
      logout,
      updateUser,
    }),
    [user, loading, login, logout, updateUser]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;