import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Authentication Errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRequest = error.config?.url?.includes('/api/auth/');
    if (error.response && error.response.status === 401 && !isAuthRequest) {
      logOutUser();
    }
    return Promise.reject(error);
  }
);

export const logOutUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('email');
  localStorage.removeItem('role');
  localStorage.removeItem('assignedStoreId');
  localStorage.removeItem('assignedStoreName');
  localStorage.removeItem('assignedWarehouseId');
  localStorage.removeItem('assignedWarehouseName');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

export default api;
