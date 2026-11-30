import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import api from './api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('edutrack_user');
    return stored ? JSON.parse(stored) as User : null;
  });
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('edutrack_access_token');
    localStorage.removeItem('edutrack_refresh_token');
    localStorage.removeItem('edutrack_user');
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('edutrack_access_token')) {
      setUser(null);
      return;
    }
    const { data } = await api.get<User>('/auth/profile');
    setUser(data);
    localStorage.setItem('edutrack_user', JSON.stringify(data));
  }, []);

  useEffect(() => {
    refreshProfile().catch(clearSession).finally(() => setLoading(false));
    const handleLogout = () => clearSession();
    window.addEventListener('edutrack:logout', handleLogout);
    return () => window.removeEventListener('edutrack:logout', handleLogout);
  }, [clearSession, refreshProfile]);

  const login = async (identifier: string, password: string) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    localStorage.setItem('edutrack_access_token', data.accessToken);
    localStorage.setItem('edutrack_refresh_token', data.refreshToken);
    localStorage.setItem('edutrack_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
