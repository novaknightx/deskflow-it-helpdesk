const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err.details) message = Object.values(err.details).join(', ');
      else if (err.message) message = err.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getTickets: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    if (params.priority && params.priority !== 'ALL') query.set('priority', params.priority);
    if (params.category && params.category !== 'ALL') query.set('category', params.category);
    const qs = query.toString();
    return request(`/tickets${qs ? `?${qs}` : ''}`);
  },
  getStats: () => request('/tickets/stats'),
  previewTriage: (title, description) =>
    request(`/tickets/triage-preview?title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}`),
  createTicket: (payload, autoTriage = true) =>
    request(`/tickets?autoTriage=${autoTriage}`, { method: 'POST', body: JSON.stringify(payload) }),
  updateTicket: (id, patch) =>
    request(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  getComments: (id) => request(`/tickets/${id}/comments`),
  addComment: (id, payload) =>
    request(`/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteTicket: (id) => request(`/tickets/${id}`, { method: 'DELETE' }),
  exportCsvUrl: () => `${API_BASE}/tickets/export`,
};
