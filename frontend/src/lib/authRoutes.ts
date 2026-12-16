import type { UserRole } from '../types';

export function getRoleHomePath(role: UserRole) {
  if (role === 'platform_admin') return '/platform';
  if (role === 'level_coordinator') return '/attendance';
  if (role === 'house_coordinator' || role === 'quiz_coordinator' || role === 'quiz_organizer') return '/events';
  if (['academic_coordinator', 'academic_head', 'exam_coordinator'].includes(role)) return '/academic-management';
  if (['eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'].includes(role)) return '/my-timetable';
  if (role === 'manager') return '/period-settings';
  return ['admin', 'principal', 'teacher'].includes(role) ? '/dashboard' : '/portal';
}
