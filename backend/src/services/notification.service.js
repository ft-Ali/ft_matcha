import { ApiError } from '../utils/ApiError.js';
import { emitToUser } from '../socket/emitter.js';
import {
  insertNotification,
  findNotificationById,
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../queries/notification.queries.js';

function mapNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    isRead: row.isRead,
    createdAt: row.createdAt,
    fromUser: row.fromUserId
      ? {
          id: row.fromUserId,
          username: row.username,
          displayName: `${row.firstName} ${row.lastName}`,
          photoUrl: row.photoUrl,
        }
      : null,
  };
}

async function pushRealtime(userId, notification) {
  const unreadCount = await getUnreadNotificationCount(userId);
  emitToUser(userId, 'notification:new', { notification, unreadCount });
}

export async function notify(userId, fromUserId, type) {
  const id = await insertNotification(userId, fromUserId, type);
  if (!id) return null;
  const row = await findNotificationById(id, userId);
  const notification = mapNotification(row);
  await pushRealtime(userId, notification);
  return notification;
}

export async function listNotifications(userId, limit = 40) {
  const rows = await getNotifications(userId, limit);
  return rows.map(mapNotification);
}

export async function countUnread(userId) {
  const count = await getUnreadNotificationCount(userId);
  return { count };
}

export async function readNotification(userId, notificationId) {
  const updated = await markNotificationRead(userId, notificationId);
  if (!updated) {
    throw ApiError.notFound('Notification introuvable');
  }
  const count = await getUnreadNotificationCount(userId);
  return { count };
}

export async function readAllNotifications(userId) {
  await markAllNotificationsRead(userId);
  return { count: 0 };
}
