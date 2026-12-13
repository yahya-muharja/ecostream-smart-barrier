import api from './axios';

export const login = (email, password) =>
  api.post('/auth/login', { email, password });

export const getBarriers = () => api.get('/barriers');

export const getBarrier = (id) => api.get(`/barriers/${id}`);

export const getTelemetry = (id, range = '24h') =>
  api.get(`/barriers/${id}/telemetry`, { params: { range } });

export const postEvacuation = (data) => api.post('/evacuations', data);

export const getEvacuations = () => api.get('/evacuations');

export const getHealth = () => api.get('/health');

export const getAlerts = (status = 'OPEN') => api.get('/alerts', { params: { status } });

export const getAllAlerts = () => api.get('/alerts');

export const patchAlert = (alertId, status) => api.patch(`/alerts/${alertId}`, { status });

export const postCommand = (id, command) =>
  api.post(`/barriers/${id}/cmd`, { command });

export const putFcmToken = (token) => api.put('/users/fcm-token', { fcm_token: token });
