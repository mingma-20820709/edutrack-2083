import { Navigate, Outlet } from 'react-router-dom';
import { Loader, Center } from '@mantine/core';
import { useAuth } from '../lib/AuthContext';
import type { UserRole } from '../types';

export function ProtectedRoute({ roles }: { roles?: UserRole[] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <Center h="100vh"><Loader /></Center>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
