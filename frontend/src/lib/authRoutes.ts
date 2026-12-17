import type { UserRole } from '../types';

export function getRoleHomePath(role: UserRole) {
  if (role === 'level_coordinator') return '/attendance';
  if (role === 'house_coordinator' || role === 'quiz_coordinator' || role === 'quiz_organizer') return '/events';
  if (['academic_coordinator', 'academic_head', 'exam_coordinator'].includes(role)) return '/dashboard';
  if (['eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'].includes(role)) return '/my-timetable';
  if (role === 'manager') return '/dashboard';
  return ['admin', 'principal', 'teacher'].includes(role) ? '/dashboard' : '/portal';
}
