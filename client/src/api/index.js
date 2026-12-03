import http from './http';

export const authApi = {
  register: (body) => http.post('/auth/register', body).then((r) => r.data),
  login: (body) => http.post('/auth/login', body).then((r) => r.data),
  me: () => http.get('/auth/me').then((r) => r.data),
  changePassword: (body) => http.post('/auth/change-password', body).then((r) => r.data),
  updatePreferences: (body) => http.patch('/auth/me/preferences', body).then((r) => r.data),
};

export const clipsApi = {
  list: (params) => http.get('/clips', { params }).then((r) => r.data),
  stats: () => http.get('/clips/stats').then((r) => r.data),
  create: (body) => http.post('/clips', body).then((r) => r.data),
  update: (id, body) => http.patch(`/clips/${id}`, body).then((r) => r.data),
  remove: (id) => http.delete(`/clips/${id}`).then((r) => r.data),
};

export const adminApi = {
  metrics: () => http.get('/admin/metrics').then((r) => r.data),
  users: () => http.get('/admin/users').then((r) => r.data),
  setStatus: (id, status) => http.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  resetPassword: (id) => http.post(`/admin/users/${id}/reset-password`).then((r) => r.data),
};
