import { query } from '../config/db.js';

export async function getConversations(userId) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.is_online AS "isOnline",
       u.last_seen AS "lastSeen",
       p.url AS "photoUrl",
       last_msg.content AS "lastMessage",
       last_msg.created_at AS "lastMessageAt",
       COALESCE(unread.count, 0)::int AS "unreadCount"
     FROM likes l1
     JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
     JOIN users u ON u.id = l2.liker_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     LEFT JOIN LATERAL (
       SELECT m.content, m.created_at
       FROM messages m
       WHERE (m.sender_id = $1 AND m.receiver_id = u.id)
          OR (m.sender_id = u.id AND m.receiver_id = $1)
       ORDER BY m.created_at DESC
       LIMIT 1
     ) last_msg ON true
     LEFT JOIN LATERAL (
       SELECT COUNT(*)::int AS count
       FROM messages m
       WHERE m.sender_id = u.id AND m.receiver_id = $1 AND m.is_read = false
     ) unread ON true
     WHERE l1.liker_id = $1 AND l1.liked_id = u.id
     ORDER BY COALESCE(last_msg.created_at, l2.created_at) DESC`,
    [userId]
  );
  return rows;
}

export async function getThreadMessages(userId, otherUserId, limit = 100) {
  const { rows } = await query(
    `SELECT
       m.id,
       m.sender_id AS "senderId",
       m.receiver_id AS "receiverId",
       m.content,
       m.is_read AS "isRead",
       m.created_at AS "createdAt"
     FROM messages m
     WHERE (m.sender_id = $1 AND m.receiver_id = $2)
        OR (m.sender_id = $2 AND m.receiver_id = $1)
     ORDER BY m.created_at ASC
     LIMIT $3`,
    [userId, otherUserId, limit]
  );
  return rows;
}

export async function insertMessage(senderId, receiverId, content) {
  const { rows } = await query(
    `INSERT INTO messages (sender_id, receiver_id, content)
     VALUES ($1, $2, $3)
     RETURNING
       id,
       sender_id AS "senderId",
       receiver_id AS "receiverId",
       content,
       is_read AS "isRead",
       created_at AS "createdAt"`,
    [senderId, receiverId, content]
  );
  return rows[0];
}

export async function markThreadAsRead(receiverId, senderId) {
  const { rowCount } = await query(
    `UPDATE messages
     SET is_read = true
     WHERE receiver_id = $1 AND sender_id = $2 AND is_read = false`,
    [receiverId, senderId]
  );
  return rowCount;
}

export async function getUnreadCount(userId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
     FROM messages
     WHERE receiver_id = $1 AND is_read = false`,
    [userId]
  );
  return rows[0].count;
}
