import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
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

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getCurrentUser: () => api.get('/auth/me'),
};

// Subjects API
export const subjectsAPI = {
  getAll: () => api.get('/subjects'),
  getById: (id) => api.get(`/subjects/${id}`),
  create: (subjectData) => api.post('/subjects', subjectData),
  update: (id, subjectData) => api.put(`/subjects/${id}`, subjectData),
  delete: (id) => api.delete(`/subjects/${id}`),
  addResource: (id, resourceData) => api.post(`/subjects/${id}/resources`, resourceData),
  removeResource: (subjectId, resourceId) =>
    api.delete(`/subjects/${subjectId}/resources/${resourceId}`),
};

// Sessions API
export const sessionsAPI = {
  getAll: (params) => api.get('/sessions', { params }),
  getById: (id) => api.get(`/sessions/${id}`),
  getRecent: () => api.get('/sessions/recent'),
  getToday: () => api.get('/sessions/today'),
  create: (sessionData) => api.post('/sessions', sessionData),
  update: (id, sessionData) => api.put(`/sessions/${id}`, sessionData),
  delete: (id) => api.delete(`/sessions/${id}`),
};

// Stats API
export const statsAPI = {
  getAll: () => api.get('/stats'),
  getWeekly: () => api.get('/stats/weekly'),
  getMonthly: () => api.get('/stats/monthly'),
  getSubjects: () => api.get('/stats/subjects'),
  getProductivity: () => api.get('/stats/productivity'),
};

// Achievements API
export const achievementsAPI = {
  getAll: () => api.get('/achievements'),
  getUnlocked: () => api.get('/achievements/unlocked'),
  checkAchievements: () => api.post('/achievements/check'),
  getProgress: () => api.get('/achievements/progress'),
};

export default api;
