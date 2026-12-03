import { createContext } from 'react';
import type { User } from '../types';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (schoolCode: string, identifier: string, password: string, rememberMe: boolean) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  clearSession: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
