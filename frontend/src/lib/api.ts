import axios from 'axios';
import {
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  updateAuthTokens,
} from './authStorage';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshRequest: Promise<string> | null = null;

function expireSession() {
  clearAuthSession();
  window.dispatchEvent(new Event('edutrack:logout'));
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const requestUrl: string = original?.url || '';
    if (
      error.response?.status !== 401
      || !original
      || original._retry
      || requestUrl.includes('/auth/login')
      || requestUrl.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      expireSession();
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      if (!refreshRequest) {
        const baseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
        refreshRequest = axios
          .post(`${baseUrl}/auth/refresh`, { refreshToken })
          .then(({ data }) => {
            updateAuthTokens(data.accessToken, data.refreshToken);
            return data.accessToken as string;
          })
          .finally(() => {
            refreshRequest = null;
          });
      }

      const accessToken = await refreshRequest;
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch {
      expireSession();
      return Promise.reject(error);
    }
  },
);

export default api;
