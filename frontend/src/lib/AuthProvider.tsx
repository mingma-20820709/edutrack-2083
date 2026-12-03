import { useCallback, useEffect, useState, type ReactNode } from 'react';
import api from './api';
import type { User } from '../types';
import { AuthContext } from './auth-context';
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  hasAuthSession,
  setAuthSession,
  storeAuthUser,
} from './authStorage';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  mustChangePassword: boolean;
  user: {
    id: string;
    email?: string;
    username?: string;
    role: User['role'];
    mustChangePassword: boolean;
  };
}

interface LoginCredentials {
  schoolCode: string;
  identifier: string;
  password: string;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [loading, setLoading] = useState(
    () => hasAuthSession() && !getStoredUser()?.mustChangePassword,
  );

  const clearSession = useCallback(() => {
    clearAuthSession();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!hasAuthSession()) {
      setUser(null);
      return null;
    }
    const { data } = await api.get<User>('/auth/profile');
    setUser(data);
    storeAuthUser(data);
    return data;
  }, []);

  useEffect(() => {
    const handleLogout = () => clearSession();
    window.addEventListener('edutrack:logout', handleLogout);
    const timer = window.setTimeout(() => {
      if (!hasAuthSession() || getStoredUser()?.mustChangePassword) return;
      refreshProfile()
        .catch(clearSession)
        .finally(() => setLoading(false));
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('edutrack:logout', handleLogout);
    };
  }, [clearSession, refreshProfile]);

  const login = async (
    schoolCode: string,
    identifier: string,
    password: string,
    rememberMe: boolean,
  ) => {
    const credentials: LoginCredentials = { schoolCode, identifier, password };
    const { data } = await api.post<LoginResponse>('/auth/login', credentials);
    const loggedInUser: User = {
      _id: data.user.id,
      ...data.user,
      isActive: true,
    };
    setAuthSession(data.accessToken, data.refreshToken, loggedInUser, rememberMe);
    setUser(loggedInUser);

    if (!loggedInUser.mustChangePassword) {
      return (await refreshProfile()) ?? loggedInUser;
    }
    return loggedInUser;
  };

  const logout = async () => {
    try {
      if (getAccessToken()) await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile, clearSession }}>
      {children}
    </AuthContext.Provider>
  );
}
