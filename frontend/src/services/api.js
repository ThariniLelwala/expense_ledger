import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
});

// Interceptor to attach Authorization header
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Auth API
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// User Search API
export const searchUsers = (query) => api.get(`/users/search?q=${encodeURIComponent(query)}`);

// Ledger API
export const createLedger = (data) => api.post('/ledgers', data);
export const getLedgers = () => api.get('/ledgers');
export const getUserLedgers = () => api.get('/ledgers/my-ledgers');
export const getLedger = (id) => api.get(`/ledgers/${id}`);
export const searchLedgerUsers = (ledgerId, query) => api.get(`/ledgers/${ledgerId}/search-users?q=${encodeURIComponent(query)}`);
export const addLedgerMember = (ledgerId, data) => api.post(`/ledgers/${ledgerId}/members`, data);

// Expense API
export const createExpense = (ledgerId, data) => api.post(`/ledgers/${ledgerId}/expenses`, data);
export const getExpenses = (ledgerId) => api.get(`/ledgers/${ledgerId}/expenses`);
export const getMyExpenses = (ledgerId) => api.get(`/ledgers/${ledgerId}/expenses/my-expenses`);
export const getSettlements = (ledgerId) => api.get(`/ledgers/${ledgerId}/expenses/settlements`);
export const getMySummary = (ledgerId) => api.get(`/ledgers/${ledgerId}/expenses/my-summary`);

// Guest API (Tokenized account-free access)
export const getGuestLedger = (token) => api.get(`/guest/${token}`);
export const createGuestExpense = (token, data) => api.post(`/guest/${token}/expenses`, data);

export default api;
