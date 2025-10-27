import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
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

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// API endpoints
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
};

export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

export const alumniAPI = {
  getAll: (params) => api.get('/alumni', { params }),
  getById: (id) => api.get(`/alumni/${id}`),
  create: (data) => api.post('/alumni', data),
  update: (id, data) => api.put(`/alumni/${id}`, data),
  delete: (id) => api.delete(`/alumni/${id}`),
  exportCSV: () => api.get('/alumni/export/csv', { responseType: 'blob' }),
  importCSV: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/alumni/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const eventsAPI = {
  getAll: (params) => api.get('/events', { params }),
  getById: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  addParticipant: (eventId, data) => api.post(`/events/${eventId}/participants`, data),
  updateParticipant: (eventId, participantId, data) =>
    api.put(`/events/${eventId}/participants/${participantId}`, data),
  removeParticipant: (eventId, participantId) =>
    api.delete(`/events/${eventId}/participants/${participantId}`),
  importParticipants: (eventId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/events/${eventId}/participants/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const surveysAPI = {
  getAll: (params) => api.get('/surveys', { params }),
  getById: (id) => api.get(`/surveys/${id}`),
  create: (data) => api.post('/surveys', data),
  update: (id, data) => api.put(`/surveys/${id}`, data),
  delete: (id) => api.delete(`/surveys/${id}`),
  addQuestion: (surveyId, data) => api.post(`/surveys/${surveyId}/questions`, data),
  updateQuestion: (surveyId, questionId, data) =>
    api.put(`/surveys/${surveyId}/questions/${questionId}`, data),
  deleteQuestion: (surveyId, questionId) =>
    api.delete(`/surveys/${surveyId}/questions/${questionId}`),
  submitResponse: (surveyId, data) => api.post(`/surveys/${surveyId}/responses`, data),
  getResponses: (surveyId, params) => api.get(`/surveys/${surveyId}/responses`, { params }),
  sendToAlumni: (surveyId, data) => api.post(`/surveys/${surveyId}/send`, data),
};

export const todosAPI = {
  getAll: (params) => api.get('/todos', { params }),
  getById: (id) => api.get(`/todos/${id}`),
  create: (data) => api.post('/todos', data),
  update: (id, data) => api.put(`/todos/${id}`, data),
  delete: (id) => api.delete(`/todos/${id}`),
  toggle: (id) => api.patch(`/todos/${id}/toggle`),
};

export const dashboardAPI = {
  getMetrics: () => api.get('/dashboard/metrics'),
  getInactiveAlumni: () => api.get('/dashboard/inactive-alumni'),
  getActivity: (params) => api.get('/dashboard/activity', { params }),
  getEventStats: () => api.get('/dashboard/event-stats'),
};

export const searchAPI = {
  search: (params) => api.get('/search', { params }),
};

export const analyticsAPI = {
  getParticipantsPerEvent: (params) => api.get('/analytics/participants-per-event', { params }),
  getContactFrequency: () => api.get('/analytics/contact-frequency'),
  getMostActiveAlumni: (params) => api.get('/analytics/most-active-alumni', { params }),
  getAlumniGrowth: (params) => api.get('/analytics/alumni-growth', { params }),
  getParticipationTrends: (params) => api.get('/analytics/participation-trends', { params }),
  comparePeriods: (params) => api.get('/analytics/compare-periods', { params }),
};
