import type { UserRole } from '../types';

export function getRoleHomePath(role: UserRole) {
  return role === 'admin' || role === 'teacher' ? '/dashboard' : '/portal';
}
