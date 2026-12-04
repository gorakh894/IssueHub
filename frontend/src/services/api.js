import axios from 'axios';

// All backend routes live under /api (e.g. POST /api/auth/login).
// Normalise whatever is in .env so the "/api" suffix can never be forgotten:
//   http://localhost:8080       -> http://localhost:8080/api
//   http://localhost:8080/api/  -> http://localhost:8080/api
const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_BASE_URL = `${RAW_BASE_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '')}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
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

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
