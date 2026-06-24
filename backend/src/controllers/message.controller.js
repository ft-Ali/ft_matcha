import { asyncHandler } from '../utils/ApiError.js';
import {
  listConversations,
  getMessages,
  sendMessage,
  markConversationRead,
  countUnread,
} from '../services/message.service.js';

export const conversationsHandler = asyncHandler(async (req, res) => {
  const conversations = await listConversations(req.userId);
  res.json({ conversations });
});

export const unreadCountHandler = asyncHandler(async (req, res) => {
  const result = await countUnread(req.userId);
  res.json(result);
});

export const threadHandler = asyncHandler(async (req, res) => {
  const otherUserId = Number(req.params.userId);
  if (Number.isNaN(otherUserId)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const messages = await getMessages(req.userId, otherUserId);
  res.json({ messages });
});

export const sendMessageHandler = asyncHandler(async (req, res) => {
  const receiverId = Number(req.params.userId);
  if (Number.isNaN(receiverId)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const message = await sendMessage(req.userId, receiverId, req.body.content);
  res.status(201).json({ message });
});

export const markReadHandler = asyncHandler(async (req, res) => {
  const otherUserId = Number(req.params.userId);
  if (Number.isNaN(otherUserId)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const result = await markConversationRead(req.userId, otherUserId);
  res.json(result);
});
