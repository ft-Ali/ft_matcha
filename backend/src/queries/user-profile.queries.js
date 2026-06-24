import { query } from '../config/db.js';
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

export async function findPublicUserById(userId) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.username,
       u.first_name,
       u.last_name,
       u.gender,
       u.sexual_preference,
       u.biography,
       u.birth_date,
       u.fame_rating,
       u.is_online,
       u.last_seen,
       u.city,
       u.neighborhood,
       u.latitude,
       u.longitude,
       u.is_verified,
       u.profile_photo_id
     FROM users u
     WHERE u.id = $1
       AND u.is_verified = true`,
    [userId]
  );
  return rows[0] || null;
}

export async function buildPublicProfile(user, viewer = null) {
  if (!user) return null;

  const [photos, tags] = await Promise.all([
    getPhotosByUserId(user.id),
    getTagsByUserId(user.id),
  ]);

  let distance = null;
  if (
    viewer?.latitude != null
    && viewer?.longitude != null
    && user.latitude != null
    && user.longitude != null
  ) {
    const { rows } = await query(
      `SELECT
         6371 * acos(LEAST(1.0, GREATEST(-1.0,
           cos(radians($1)) * cos(radians($2))
           * cos(radians($3) - radians($4))
           + sin(radians($1)) * sin(radians($2))
         ))) AS distance`,
      [viewer.latitude, user.latitude, user.longitude, viewer.longitude]
    );
    distance = rows[0]?.distance != null ? Number(rows[0].distance.toFixed(1)) : null;
  }

  return {
    id: user.id,
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    displayName: `${user.first_name} ${user.last_name}`,
    gender: user.gender,
    sexualPreference: user.sexual_preference,
    biography: user.biography,
    birthDate: user.birth_date,
    age: calculateAge(user.birth_date),
    fameRating: Number((user.fame_rating / 20).toFixed(1)),
    fameScore: user.fame_rating,
    isOnline: user.is_online,
    lastSeen: user.last_seen,
    city: user.city,
    neighborhood: user.neighborhood,
    locationLabel: [user.neighborhood, user.city].filter(Boolean).join(', ') || null,
    distance,
    photos,
    tags: tags.map((t) => t.name),
    isVerified: user.is_verified,
  };
}
