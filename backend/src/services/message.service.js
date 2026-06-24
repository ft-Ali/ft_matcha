import { ApiError } from '../utils/ApiError.js';
import {
  getBlockStatus,
  isMatch,
} from '../queries/interaction.queries.js';
import { notify } from './notification.service.js';
import { findPublicUserById } from '../queries/user-profile.queries.js';
import {
  getConversations,
  getThreadMessages,
  insertMessage,
  markThreadAsRead,
  getUnreadCount,
} from '../queries/message.queries.js';

function formatLastSeen(isOnline, lastSeen) {
  if (isOnline) return 'En ligne';
  if (!lastSeen) return 'Hors ligne';
  const diffMs = Date.now() - new Date(lastSeen).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  return `Il y a ${Math.floor(hours / 24)}j`;
}

function mapConversation(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: `${row.firstName} ${row.lastName}`,
    photoUrl: row.photoUrl,
    isOnline: row.isOnline,
    lastActive: formatLastSeen(row.isOnline, row.lastSeen),
    lastMessage: row.lastMessage,
    lastMessageAt: row.lastMessageAt,
    unreadCount: row.unreadCount,
  };
}

function mapMessage(row) {
  return {
    id: row.id,
    senderId: row.senderId,
    receiverId: row.receiverId,
    content: row.content,
    isRead: row.isRead,
    createdAt: row.createdAt,
  };
}

async function assertCanMessage(senderId, receiverId) {
  if (senderId === receiverId) {
    throw ApiError.badRequest('Impossible de vous envoyer un message');
  }

  const target = await findPublicUserById(receiverId);
  if (!target) {
    throw ApiError.notFound('Utilisateur introuvable');
  }

  const block = await getBlockStatus(senderId, receiverId);
  if (block.blockedByMe || block.blockedMe) {
    throw ApiError.forbidden('Conversation inaccessible');
  }

  const matched = await isMatch(senderId, receiverId);
  if (!matched) {
    throw ApiError.forbidden('Vous devez être en match pour envoyer un message');
  }
}

function validateContent(content) {
  const trimmed = content?.trim();
  if (!trimmed) {
    throw ApiError.badRequest('Le message ne peut pas être vide');
  }
  if (trimmed.length > 2000) {
    throw ApiError.badRequest('Message trop long (2000 caractères max)');
  }
  return trimmed;
}

export async function listConversations(userId) {
  const rows = await getConversations(userId);
  return rows.map(mapConversation);
}

export async function getMessages(userId, otherUserId) {
  await assertCanMessage(userId, otherUserId);
  const rows = await getThreadMessages(userId, otherUserId);
  return rows.map(mapMessage);
}

export async function sendMessage(senderId, receiverId, content) {
  await assertCanMessage(senderId, receiverId);
  const trimmed = validateContent(content);
  const message = await insertMessage(senderId, receiverId, trimmed);
  await notify(receiverId, senderId, 'message');
  return mapMessage(message);
}

export async function markConversationRead(userId, otherUserId) {
  await assertCanMessage(userId, otherUserId);
  const count = await markThreadAsRead(userId, otherUserId);
  return { marked: count };
}

export async function countUnread(userId) {
  const count = await getUnreadCount(userId);
  return { count };
}
