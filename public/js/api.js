// api.js - Goi ve backend Express (khong can dang nhap)

const API_BASE = ''; // cung domain (frontend + backend deploy chung 1 Render service)

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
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
