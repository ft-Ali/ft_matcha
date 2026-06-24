import { query } from '../config/db.js';

export async function findUserByEmail(email) {
  const { rows } = await query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

export async function findUserByUsername(username) {
  const { rows } = await query(
    'SELECT * FROM users WHERE username = $1',
    [username]
  );
  return rows[0] || null;
}

export async function findUserById(id) {
  const { rows } = await query(
    'SELECT * FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

export async function findUserByVerificationToken(token) {
  const { rows } = await query(
    'SELECT * FROM users WHERE verification_token = $1',
    [token]
  );
  return rows[0] || null;
}

export async function findUserByResetToken(token) {
  const { rows } = await query(
    `SELECT * FROM users
     WHERE reset_token = $1
       AND reset_token_expires > NOW()`,
    [token]
  );
  return rows[0] || null;
}

export async function createUser({ email, username, lastName, firstName, passwordHash, verificationToken }) {
  const { rows } = await query(
    `INSERT INTO users (email, username, last_name, first_name, password_hash, verification_token)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, email, username, last_name, first_name, is_verified, created_at`,
    [email, username, lastName, firstName, passwordHash, verificationToken]
  );
  return rows[0];
}

export async function verifyUserEmail(userId) {
  await query(
    `UPDATE users
     SET is_verified = TRUE, updated_at = NOW()
     WHERE id = $1`,
    [userId]
  );
}

export async function setResetToken(userId, token, expiresAt) {
  await query(
    `UPDATE users
     SET reset_token = $1, reset_token_expires = $2, updated_at = NOW()
     WHERE id = $3`,
    [token, expiresAt, userId]
  );
}

export async function updatePassword(userId, passwordHash) {
  await query(
    `UPDATE users
     SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = NOW()
     WHERE id = $2`,
    [passwordHash, userId]
  );
}

export async function setUserOnline(userId, isOnline) {
  await query(
    `UPDATE users
     SET is_online = $1,
         last_seen = NOW(),
         verification_token = CASE WHEN is_verified THEN NULL ELSE verification_token END,
         updated_at = NOW()
     WHERE id = $2`,
    [isOnline, userId]
  );
}

export async function deleteUser(userId) {
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [userId]);
  return rowCount > 0;
}

export function toPublicUser(user) {
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    isVerified: user.is_verified,
    fameRating: user.fame_rating,
    isOnline: user.is_online,
    lastSeen: user.last_seen,
    createdAt: user.created_at,
  };
}
