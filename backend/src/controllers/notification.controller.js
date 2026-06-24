import { asyncHandler } from '../utils/ApiError.js';
import {
  listNotifications,
  countUnread,
  readNotification,
  readAllNotifications,
} from '../services/notification.service.js';

export const listHandler = asyncHandler(async (req, res) => {
  const notifications = await listNotifications(req.userId);
  res.json({ notifications });
});

export const unreadCountHandler = asyncHandler(async (req, res) => {
  const result = await countUnread(req.userId);
  res.json(result);
});

export const markReadHandler = asyncHandler(async (req, res) => {
  const notificationId = Number(req.params.id);
  if (Number.isNaN(notificationId)) {
    return res.status(400).json({ error: 'ID invalide' });
  }
  const result = await readNotification(req.userId, notificationId);
  res.json(result);
});

export const markAllReadHandler = asyncHandler(async (req, res) => {
  const result = await readAllNotifications(req.userId);
  res.json(result);
});
