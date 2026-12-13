import axios from 'axios';

// Dinamis: jalan di localhost maupun diakses dari HP/tablet lewat IP laptop.
// Override lewat REACT_APP_API_URL bila backend berada di host lain.
const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const baseURL =
  process.env.REACT_APP_API_URL || `${window.location.protocol}//${host}:3000/api`;

const api = axios.create({ baseURL, timeout: 10000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecostream_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ecostream_token');
      localStorage.removeItem('ecostream_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
