import type { UserRole } from '../types';

export function getRoleHomePath(role: UserRole) {
  if (role === 'academic_coordinator') return '/academic-management';
  if (role === 'manager') return '/period-settings';
  return role === 'admin' || role === 'teacher' ? '/dashboard' : '/portal';
}
