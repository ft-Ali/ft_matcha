import { query } from '../config/db.js';

export async function insertNotification(userId, fromUserId, type) {
  const params = [userId, fromUserId, type];

  if (type === 'view') {
    const { rows } = await query(
      `INSERT INTO notifications (user_id, from_user_id, type)
       SELECT $1, $2, $3::varchar
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications
         WHERE user_id = $1
           AND from_user_id = $2
           AND type = $3
           AND created_at > NOW() - INTERVAL '1 day'
       )
       RETURNING id`,
      params
    );
    return rows[0]?.id ?? null;
  }

  const { rows } = await query(
    `INSERT INTO notifications (user_id, from_user_id, type)
     VALUES ($1, $2, $3)
     RETURNING id`,
    params
  );
  return rows[0].id;
}

export async function findNotificationById(notificationId, userId) {
  const { rows } = await query(
    `SELECT
       n.id,
       n.type,
       n.is_read AS "isRead",
       n.created_at AS "createdAt",
       u.id AS "fromUserId",
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       p.url AS "photoUrl"
     FROM notifications n
     LEFT JOIN users u ON u.id = n.from_user_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     WHERE n.id = $1 AND n.user_id = $2`,
    [notificationId, userId]
  );
  return rows[0] || null;
}

export async function getNotifications(userId, limit = 40) {
  const { rows } = await query(
    `SELECT
       n.id,
       n.type,
       n.is_read AS "isRead",
       n.created_at AS "createdAt",
       u.id AS "fromUserId",
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       p.url AS "photoUrl"
     FROM notifications n
     LEFT JOIN users u ON u.id = n.from_user_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

export async function getUnreadNotificationCount(userId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
     FROM notifications
     WHERE user_id = $1 AND is_read = false`,
    [userId]
  );
  return rows[0].count;
}

export async function markNotificationRead(userId, notificationId) {
  const { rowCount } = await query(
    `UPDATE notifications
     SET is_read = true
     WHERE id = $1 AND user_id = $2 AND is_read = false`,
    [notificationId, userId]
  );
  return rowCount > 0;
}

export async function markAllNotificationsRead(userId) {
  const { rowCount } = await query(
    `UPDATE notifications
     SET is_read = true
     WHERE user_id = $1 AND is_read = false`,
    [userId]
  );
  return rowCount;
}
