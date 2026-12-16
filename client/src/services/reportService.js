import api from './api.js';

const get = (path, date) => api.get(`/reports/${path}`, { params: date ? { date } : {} }).then((r) => r.data.data);

export const getSummary = (date) => get('summary', date);
export const getDaily = (date) => get('daily', date);
export const getMonthToDate = (date) => get('month-to-date', date);
export const getPreviousMonth = (date) => get('previous-month', date);
