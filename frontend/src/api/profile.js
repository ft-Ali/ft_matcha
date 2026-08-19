import { api } from './client';

export const profileApi = {
  getMe: () => api.get('/profile/me'),
  updateMe: (data) => api.put('/profile/me', data),
  updateLocation: (data) => api.put('/profile/location', data),
  locateByIp: () => api.post('/profile/location/ip'),
  getTags: () => api.get('/profile/tags'),
  addTag: (name) => api.post('/profile/tags', { name }),
  removeTag: (name) => api.delete(`/profile/tags/${encodeURIComponent(name)}`),
  uploadPhoto: (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    return api.upload('/profile/photos', formData);
  },
  deletePhoto: (id) => api.delete(`/profile/photos/${id}`),
  setProfilePhoto: (id) => api.patch(`/profile/photos/${id}/profile`),
  getViews: () => api.get('/profile/views'),
  getLikesReceived: () => api.get('/profile/likes-received'),
};
