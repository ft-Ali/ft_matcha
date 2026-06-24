import { api } from './client';

export const messagesApi = {
  getConversations: () => api.get('/messages/conversations'),
  getUnreadCount: () => api.get('/messages/unread-count'),
  getThread: (userId) => api.get(`/messages/${userId}`),
  send: (userId, content) => api.post(`/messages/${userId}`, { content }),
  markRead: (userId) => api.patch(`/messages/${userId}/read`),
};
