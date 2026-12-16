import api from './api.js';

export const listReadings = (params) => api.get('/readings', { params }).then((r) => r.data.data);
export const getReading = (id) => api.get(`/readings/${id}`).then((r) => r.data.data.reading);
export const createReading = (payload) => api.post('/readings', payload).then((r) => r.data.data.reading);
export const updateReading = (id, payload) => api.put(`/readings/${id}`, payload).then((r) => r.data.data.reading);
export const deleteReading = (id) => api.delete(`/readings/${id}`);
