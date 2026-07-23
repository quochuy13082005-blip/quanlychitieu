// api.js - Goi ve backend Express, tu dong gan JWT token

const API_BASE = ''; // cung domain (frontend + backend deploy chung 1 Render service)

function getToken() {
  return localStorage.getItem('nqh_token');
}
function setToken(token) {
  localStorage.setItem('nqh_token', token);
}
function clearToken() {
  localStorage.removeItem('nqh_token');
  localStorage.removeItem('nqh_user');
}
function getStoredUser() {
  try { return JSON.parse(localStorage.getItem('nqh_user')); } catch { return null; }
}
function setStoredUser(user) {
  localStorage.setItem('nqh_user', JSON.stringify(user));
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try { data = await res.json(); } catch { /* no body */ }

  if (!res.ok) {
    throw new Error(data.error || 'Có lỗi xảy ra, vui lòng thử lại.');
  }
  return data;
}

const Api = {
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/api/auth/me'),
  listTransactions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/transactions${qs ? '?' + qs : ''}`);
  },
  createTransaction: (payload) => apiRequest('/api/transactions', { method: 'POST', body: payload }),
  updateTransaction: (id, payload) => apiRequest(`/api/transactions/${id}`, { method: 'PUT', body: payload }),
  deleteTransaction: (id) => apiRequest(`/api/transactions/${id}`, { method: 'DELETE' }),
  stats: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/stats${qs ? '?' + qs : ''}`);
  },
};
