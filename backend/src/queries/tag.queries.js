import { query } from '../config/db.js';

export async function findOrCreateTag(name) {
  const normalized = name.trim().toLowerCase();
  const existing = await query('SELECT id, name FROM tags WHERE name = $1', [normalized]);
  if (existing.rows[0]) return existing.rows[0];

  const { rows } = await query(
    'INSERT INTO tags (name) VALUES ($1) RETURNING id, name',
    [normalized]
  );
  return rows[0];
}

export async function getTagsByUserId(userId) {
  const { rows } = await query(
    `SELECT t.id, t.name
     FROM tags t
     JOIN user_tags ut ON ut.tag_id = t.id
     WHERE ut.user_id = $1
     ORDER BY t.name ASC`,
    [userId]
  );
  return rows;
}

export async function getAllTags(limit = 50) {
  const { rows } = await query(
    `SELECT t.name, COUNT(ut.user_id)::int AS usage_count
     FROM tags t
     LEFT JOIN user_tags ut ON ut.tag_id = t.id
     GROUP BY t.id, t.name
     ORDER BY usage_count DESC, t.name ASC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function addTagToUser(userId, tagId) {
  await query(
    `INSERT INTO user_tags (user_id, tag_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, tagId]
  );
}

export async function removeTagFromUser(userId, tagName) {
  const { rowCount } = await query(
    `DELETE FROM user_tags
     WHERE user_id = $1
       AND tag_id = (SELECT id FROM tags WHERE name = $2)`,
    [userId, tagName.trim().toLowerCase()]
  );
  return rowCount > 0;
}

export async function getCommonTagsCount(userId, otherUserId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
     FROM user_tags ut1
     JOIN user_tags ut2 ON ut1.tag_id = ut2.tag_id
     WHERE ut1.user_id = $1 AND ut2.user_id = $2`,
    [userId, otherUserId]
  );
  return rows[0].count;
}
