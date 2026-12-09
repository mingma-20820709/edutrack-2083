import type { User } from '../types';

const accessTokenKey = 'edutrack_access_token';
const refreshTokenKey = 'edutrack_refresh_token';
const userKey = 'edutrack_user';

function getActiveStorage(): Storage | null {
  if (
    localStorage.getItem(accessTokenKey)
    || localStorage.getItem(refreshTokenKey)
  ) {
    return localStorage;
  }
  if (
    sessionStorage.getItem(accessTokenKey)
    || sessionStorage.getItem(refreshTokenKey)
  ) {
    return sessionStorage;
  }
  return null;
}

export function getAccessToken() {
  return localStorage.getItem(accessTokenKey)
    || sessionStorage.getItem(accessTokenKey);
}

export function getRefreshToken() {
  return localStorage.getItem(refreshTokenKey)
    || sessionStorage.getItem(refreshTokenKey);
}

export function hasAuthSession() {
  return Boolean(getAccessToken() || getRefreshToken());
}

export function setAuthSession(
  accessToken: string,
  refreshToken: string,
  user: User,
  rememberMe: boolean,
) {
  clearAuthSession();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(accessTokenKey, accessToken);
  storage.setItem(refreshTokenKey, refreshToken);
  storage.setItem(userKey, JSON.stringify(user));
}

export function updateAuthTokens(accessToken: string, refreshToken: string) {
  const storage = getActiveStorage();
  if (!storage) return;
  storage.setItem(accessTokenKey, accessToken);
  storage.setItem(refreshTokenKey, refreshToken);
}

export function getStoredUser(): User | null {
  const storage = getActiveStorage();
  const stored = storage?.getItem(userKey);
  if (!stored) return null;

  try {
    const user: unknown = JSON.parse(stored);
    if (
      user
      && typeof user === 'object'
      && 'role' in user
      && [
        'admin', 'academic_coordinator', 'eca_coordinator', 'academic_head',
        'principal', 'exam_coordinator', 'quiz_club_coach', 'dance_coach',
        'sports_coach', 'manager', 'teacher', 'student', 'parent',
      ].includes(String(user.role))
    ) {
      return user as User;
    }
  } catch {
    storage?.removeItem(userKey);
  }

  return null;
}

export function storeAuthUser(user: User) {
  getActiveStorage()?.setItem(userKey, JSON.stringify(user));
}

export function clearAuthSession() {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(accessTokenKey);
    storage.removeItem(refreshTokenKey);
    storage.removeItem(userKey);
  }
}
