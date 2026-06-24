import { query } from '../config/db.js';

export async function getPhotosByUserId(userId) {
  const { rows } = await query(
    `SELECT id, url, is_profile AS "isProfile", created_at AS "createdAt"
     FROM photos WHERE user_id = $1 ORDER BY is_profile DESC, created_at ASC`,
    [userId]
  );
  return rows;
}

export async function countPhotosByUserId(userId) {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS count FROM photos WHERE user_id = $1',
    [userId]
  );
  return rows[0].count;
}

export async function findPhotoById(photoId, userId) {
  const { rows } = await query(
    'SELECT * FROM photos WHERE id = $1 AND user_id = $2',
    [photoId, userId]
  );
  return rows[0] || null;
}

export async function createPhoto(userId, url, isProfile = false) {
  const { rows } = await query(
    `INSERT INTO photos (user_id, url, is_profile)
     VALUES ($1, $2, $3)
     RETURNING id, url, is_profile AS "isProfile", created_at AS "createdAt"`,
    [userId, url, isProfile]
  );
  return rows[0];
}

export async function deletePhoto(photoId, userId) {
  const { rows } = await query(
    'DELETE FROM photos WHERE id = $1 AND user_id = $2 RETURNING id, url',
    [photoId, userId]
  );
  return rows[0] || null;
}

export async function clearProfilePhotoFlag(userId) {
  await query(
    'UPDATE photos SET is_profile = FALSE WHERE user_id = $1',
    [userId]
  );
}

export async function setPhotoAsProfile(photoId, userId) {
  await clearProfilePhotoFlag(userId);
  const { rows } = await query(
    `UPDATE photos SET is_profile = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id, url, is_profile AS "isProfile"`,
    [photoId, userId]
  );
  if (rows[0]) {
    await query(
      'UPDATE users SET profile_photo_id = $1, updated_at = NOW() WHERE id = $2',
      [photoId, userId]
    );
  }
  return rows[0] || null;
}

export async function getFirstPhoto(userId) {
  const { rows } = await query(
    'SELECT id FROM photos WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}
