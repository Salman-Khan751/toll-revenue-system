import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Video API
export const uploadVideo = (formData) => 
  api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const processVideo = (data) => api.post('/process', data);

// Statistics API
export const getStatistics = () => api.get('/statistics');

// Anomalies API
export const getAnomalies = (params) => 
  api.get('/anomalies', { params });

export const markAnomalyResolved = (anomalyId, data) => 
  api.post(`/anomalies/${anomalyId}/resolve`, data);

export const deleteAnomaly = (anomalyId) => 
  api.delete(`/anomalies/${anomalyId}`);

// Settings API
export const getSettings = () => api.get('/settings');

export const updateSettings = (data) => api.post('/settings', data);

export const resetSettings = () => api.post('/settings/reset');

// System Control API
export const resetCounters = () => api.post('/reset');

export const startLiveFeed = (data) => api.post('/live/start', data);

export const stopLiveFeed = () => api.post('/live/stop');

// Export API
export const exportData = (params) => 
  api.get('/export', { params });

// Jobs API
export const getJobStatus = (jobId) => 
  api.get(`/jobs/${jobId}`);

// Health check
export const healthCheck = () => api.get('/health');

const apiService = {
  uploadVideo,
  processVideo,
  getStatistics,
  getAnomalies,
  markAnomalyResolved,
  deleteAnomaly,
  getSettings,
  updateSettings,
  resetSettings,
  resetCounters,
  startLiveFeed,
  stopLiveFeed,
  exportData,
  getJobStatus,
  healthCheck,
};

export default apiService;