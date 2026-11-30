import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('edutrack_access_token');
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original?._retry) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('edutrack_refresh_token');
    if (!refreshToken) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL || '/api'}/auth/refresh`,
        { refreshToken },
      );
      localStorage.setItem('edutrack_access_token', data.accessToken);
      localStorage.setItem('edutrack_refresh_token', data.refreshToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch {
      localStorage.removeItem('edutrack_access_token');
      localStorage.removeItem('edutrack_refresh_token');
      localStorage.removeItem('edutrack_user');
      window.dispatchEvent(new Event('edutrack:logout'));
      return Promise.reject(error);
    }
  },
);

export default api;
