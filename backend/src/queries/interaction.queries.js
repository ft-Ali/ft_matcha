import { query } from '../config/db.js';

export async function getBlockStatus(viewerId, targetId) {
  const { rows } = await query(
    `SELECT
       EXISTS (
         SELECT 1 FROM blocks
         WHERE blocker_id = $1 AND blocked_id = $2
       ) AS "blockedByMe",
       EXISTS (
         SELECT 1 FROM blocks
         WHERE blocker_id = $2 AND blocked_id = $1
       ) AS "blockedMe"`,
    [viewerId, targetId]
  );
  return rows[0];
}

export async function hasLiked(likerId, likedId) {
  const { rows } = await query(
    `SELECT 1 FROM likes WHERE liker_id = $1 AND liked_id = $2`,
    [likerId, likedId]
  );
  return rows.length > 0;
}

export async function createLike(likerId, likedId) {
  const { rows } = await query(
    `INSERT INTO likes (liker_id, liked_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING
     RETURNING id, created_at AS "createdAt"`,
    [likerId, likedId]
  );
  return rows[0] || null;
}

export async function deleteLike(likerId, likedId) {
  const { rowCount } = await query(
    `DELETE FROM likes WHERE liker_id = $1 AND liked_id = $2`,
    [likerId, likedId]
  );
  return rowCount > 0;
}

export async function isMatch(userId, otherId) {
  const { rows } = await query(
    `SELECT 1 FROM likes l1
     JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
     WHERE l1.liker_id = $1 AND l1.liked_id = $2`,
    [userId, otherId]
  );
  return rows.length > 0;
}

export async function recordVisit(visitorId, visitedId) {
  const { rows } = await query(
    `SELECT id FROM visits
     WHERE visitor_id = $1 AND visited_id = $2
       AND created_at > NOW() - INTERVAL '1 day'
     LIMIT 1`,
    [visitorId, visitedId]
  );
  if (rows.length > 0) return false;

  await query(
    `INSERT INTO visits (visitor_id, visited_id) VALUES ($1, $2)`,
    [visitorId, visitedId]
  );
  return true;
}

export async function createBlock(blockerId, blockedId) {
  await query(
    `INSERT INTO blocks (blocker_id, blocked_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [blockerId, blockedId]
  );
  await query(
    `DELETE FROM likes
     WHERE (liker_id = $1 AND liked_id = $2)
        OR (liker_id = $2 AND liked_id = $1)`,
    [blockerId, blockedId]
  );
}

export async function deleteBlock(blockerId, blockedId) {
  const { rowCount } = await query(
    `DELETE FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`,
    [blockerId, blockedId]
  );
  return rowCount > 0;
}

export async function createReport(reporterId, reportedId, reason) {
  const { rows } = await query(
    `INSERT INTO reports (reporter_id, reported_id, reason)
     VALUES ($1, $2, $3)
     ON CONFLICT (reporter_id, reported_id)
     DO UPDATE SET reason = EXCLUDED.reason, created_at = NOW()
     RETURNING id, created_at AS "createdAt"`,
    [reporterId, reportedId, reason || null]
  );
  return rows[0];
}

export async function createNotification(userId, fromUserId, type) {
  await query(
    `INSERT INTO notifications (user_id, from_user_id, type)
     VALUES ($1, $2, $3)`,
    [userId, fromUserId, type]
  );
}

export async function getRelationship(viewerId, targetId) {
  const { rows } = await query(
    `SELECT
       EXISTS (
         SELECT 1 FROM likes WHERE liker_id = $1 AND liked_id = $2
       ) AS "hasLiked",
       EXISTS (
         SELECT 1 FROM likes WHERE liker_id = $2 AND liked_id = $1
       ) AS "likedMe",
       EXISTS (
         SELECT 1 FROM likes l1
         JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
         WHERE l1.liker_id = $1 AND l1.liked_id = $2
       ) AS "isMatch",
       EXISTS (
         SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2
       ) AS "blockedByMe",
       EXISTS (
         SELECT 1 FROM blocks WHERE blocker_id = $2 AND blocked_id = $1
       ) AS "blockedMe"`,
    [viewerId, targetId]
  );
  return rows[0];
}

export async function getSentLikes(userId, limit = 50) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.birth_date AS "birthDate",
       u.fame_rating AS "fameScore",
       u.is_online AS "isOnline",
       u.last_seen AS "lastSeen",
       u.city,
       u.neighborhood,
       u.biography,
       p.url AS "photoUrl",
       l.created_at AS "likedAt",
       EXISTS (
         SELECT 1 FROM likes l2
         WHERE l2.liker_id = u.id AND l2.liked_id = $1
       ) AS "isMatch"
     FROM likes l
     JOIN users u ON u.id = l.liked_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     WHERE l.liker_id = $1
     ORDER BY l.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

export async function getMatches(userId, limit = 50) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.birth_date AS "birthDate",
       u.fame_rating AS "fameScore",
       u.is_online AS "isOnline",
       u.last_seen AS "lastSeen",
       u.city,
       u.neighborhood,
       u.biography,
       p.url AS "photoUrl",
       GREATEST(l1.created_at, l2.created_at) AS "matchedAt"
     FROM likes l1
     JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
     JOIN users u ON u.id = l2.liker_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     WHERE l1.liker_id = $1 AND l1.liked_id = u.id
     ORDER BY "matchedAt" DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}
