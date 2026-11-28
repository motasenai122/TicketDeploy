import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      // Token expired, revoked, or invalid -> redirect to login
      if (status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }

      // First access / reset password required -> redirect to /change-password
      if (status === 403 && data?.code === 'PASSWORD_CHANGE_REQUIRED') {
        if (window.location.pathname !== '/change-password') {
          window.location.href = '/change-password';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;