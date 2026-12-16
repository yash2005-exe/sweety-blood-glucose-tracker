
import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
api.interceptors.request.use((config) => {
  if (timeZone) config.headers['X-Timezone'] = timeZone;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new Event('sweety:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiError(error) {
  const data = error?.response?.data;
  if (data?.message) return { message: data.message, fields: data.errors || {}, status: error.response.status };
  if (error?.code === 'ERR_NETWORK') {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {}, status: 0 };
  }
  return { message: 'Something went wrong. Please try again.', fields: {}, status: error?.response?.status || 0 };
}

export default api;
