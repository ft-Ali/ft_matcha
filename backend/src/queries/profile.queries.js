import { query } from '../config/db.js';
import { hasValidCoordinates } from '../utils/geocoding.js';
import { getPhotosByUserId } from './photo.queries.js';
import { getTagsByUserId } from './tag.queries.js';

function calculateAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export async function updateUserProfile(userId, fields) {
  const allowed = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    gender: 'gender',
    sexualPreference: 'sexual_preference',
    biography: 'biography',
    birthDate: 'birth_date',
  };

  const sets = [];
  const values = [];
  let index = 1;

  for (const [key, column] of Object.entries(allowed)) {
    if (fields[key] !== undefined) {
      sets.push(`${column} = $${index}`);
      values.push(fields[key]);
      index += 1;
    }
  }

  if (sets.length === 0) return findUserById(userId);

  sets.push('updated_at = NOW()');
  values.push(userId);

  const { rows } = await query(
    `UPDATE users SET ${sets.join(', ')} WHERE id = $${index} RETURNING *`,
    values
  );
  return rows[0];
}

export async function updateUserLocation(userId, { latitude, longitude, city, neighborhood, locationConsent }) {
  const { rows } = await query(
    `UPDATE users
     SET latitude = $1,
         longitude = $2,
         city = $3,
         neighborhood = $4,
         location_consent = $5,
         updated_at = NOW()
     WHERE id = $6
     RETURNING *`,
    [latitude ?? null, longitude ?? null, city ?? null, neighborhood ?? null, locationConsent ?? false, userId]
  );
  return rows[0];
}

export async function findUserById(userId) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [userId]);
  return rows[0] || null;
}

export async function updateFameRating(userId, score) {
  await query(
    'UPDATE users SET fame_rating = $1, updated_at = NOW() WHERE id = $2',
    [score, userId]
  );
}

export async function getProfileStats(userId) {
  const { rows } = await query(
    `SELECT
       (SELECT COUNT(*)::int FROM likes WHERE liked_id = $1) AS likes_received,
       (SELECT COUNT(*)::int FROM visits WHERE visited_id = $1) AS profile_views,
       (SELECT COUNT(*)::int FROM likes l1
        JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
        WHERE l1.liker_id = $1) AS matches_count`,
    [userId]
  );
  return rows[0];
}

export async function getProfileViews(userId, limit = 20) {
  const { rows } = await query(
    `SELECT *
     FROM (
       SELECT DISTINCT ON (v.visitor_id)
         u.id,
         u.username,
         u.first_name AS "firstName",
         u.last_name AS "lastName",
         u.birth_date AS "birthDate",
         u.city,
         u.neighborhood,
         u.is_online AS "isOnline",
         u.fame_rating AS "fameRating",
         p.url AS "photoUrl",
         v.created_at AS "viewedAt"
       FROM visits v
       JOIN users u ON u.id = v.visitor_id
       LEFT JOIN photos p ON p.id = u.profile_photo_id
       WHERE v.visited_id = $1
       ORDER BY v.visitor_id, v.created_at DESC
     ) AS views
     ORDER BY "viewedAt" DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

export async function getLikesReceived(userId, limit = 20) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.username,
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.birth_date AS "birthDate",
       u.biography,
       u.city,
       u.neighborhood,
       u.is_online AS "isOnline",
       u.fame_rating AS "fameRating",
       p.url AS "photoUrl",
       l.created_at AS "likedAt",
       EXISTS (
         SELECT 1 FROM likes l2
         WHERE l2.liker_id = $1 AND l2.liked_id = u.id
       ) AS "isMatch"
     FROM likes l
     JOIN users u ON u.id = l.liker_id
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     WHERE l.liked_id = $1
     ORDER BY l.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

function buildLocationLabel(user) {
  const parts = [user.neighborhood, user.city].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');

  if (!user.location_consent || !hasValidCoordinates(user.latitude, user.longitude)) {
    return null;
  }

  const lat = Number(user.latitude);
  const lng = Number(user.longitude);
  return `Position GPS (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
}

function buildProfileCompleteness(user, photos) {
  const checks = {
    verified: Boolean(user.is_verified),
    gender: Boolean(user.gender),
    birthDate: Boolean(user.birth_date),
    photo: Boolean(user.profile_photo_id) || photos.length > 0,
    location: Boolean(
      user.city?.trim()
      || user.neighborhood?.trim()
      || hasValidCoordinates(user.latitude, user.longitude)
    ),
  };

  const missing = [];
  if (!checks.verified) missing.push('Vérifiez votre email');
  if (!checks.gender) missing.push('Renseignez votre genre');
  if (!checks.birthDate) missing.push('Renseignez votre date de naissance');
  if (!checks.photo) missing.push('Ajoutez au moins une photo de profil');
  if (!checks.location) missing.push('Saisissez une ville ou activez le GPS');

  return {
    isDiscoverReady: missing.length === 0,
    checks,
    missing,
  };
}

export async function buildFullProfile(user) {
  if (!user) return null;

  const [photos, tags, stats] = await Promise.all([
    getPhotosByUserId(user.id),
    getTagsByUserId(user.id),
    getProfileStats(user.id),
  ]);

  const fameDisplay = Number((user.fame_rating / 20).toFixed(1));

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    gender: user.gender,
    sexualPreference: user.sexual_preference,
    biography: user.biography,
    birthDate: user.birth_date,
    age: calculateAge(user.birth_date),
    latitude: user.latitude != null ? Number(user.latitude) : null,
    longitude: user.longitude != null ? Number(user.longitude) : null,
    city: user.city,
    neighborhood: user.neighborhood,
    locationConsent: user.location_consent,
    locationLabel: buildLocationLabel(user),
    completeness: buildProfileCompleteness(user, photos),
    fameRating: fameDisplay,
    fameScore: user.fame_rating,
    isOnline: user.is_online,
    lastSeen: user.last_seen,
    isVerified: user.is_verified,
    photos,
    tags: tags.map((t) => t.name),
    stats: {
      likesReceived: stats.likes_received,
      profileViews: stats.profile_views,
      matches: stats.matches_count,
    },
    createdAt: user.created_at,
  };
}
