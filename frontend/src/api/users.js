import { api } from './client';

export const usersApi = {
  getProfile: (id) => api.get(`/users/${id}`),
  like: (id) => api.post(`/users/${id}/like`),
  unlike: (id) => api.delete(`/users/${id}/like`),
  block: (id) => api.post(`/users/${id}/block`),
  unblock: (id) => api.delete(`/users/${id}/block`),
  report: (id, reason) => api.post(`/users/${id}/report`, { reason }),
  getSentLikes: () => api.get('/users/likes/sent'),
  getMatches: () => api.get('/users/matches'),
};
