import { query } from '../config/db.js';

const SORT_OPTIONS = new Set(['relevance', 'distance', 'age', 'fame', 'tags']);

function buildOrderBy(sortBy) {
  switch (sortBy) {
    case 'distance':
      return 'distance_km ASC NULLS LAST, common_tags DESC, u.fame_rating DESC';
    case 'age':
      return 'u.birth_date DESC NULLS LAST';
    case 'fame':
      return 'u.fame_rating DESC, common_tags DESC';
    case 'tags':
      return 'common_tags DESC, u.fame_rating DESC';
    case 'relevance':
    default:
      return 'relevance_score DESC, distance_km ASC NULLS LAST';
  }
}

export async function searchProfiles(viewerId, options) {
  const {
    ageMin = 18,
    ageMax = 99,
    fameMin = 0,
    fameMax = 5,
    maxDistance = 100,
    tags = [],
    sortBy = 'relevance',
    onlineOnly = false,
    useGps = true,
    refLatitude = null,
    refLongitude = null,
    page = 1,
    limit = 24,
  } = options;

  const safeSort = SORT_OPTIONS.has(sortBy) ? sortBy : 'relevance';
  const offset = (Math.max(1, page) - 1) * limit;
  const tagList = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  const fameMinScore = fameMin * 20;
  const fameMaxScore = fameMax * 20;

  const params = [
    viewerId,
    ageMin,
    ageMax,
    fameMinScore,
    fameMaxScore,
    maxDistance,
    tagList,
    onlineOnly,
    limit,
    offset,
    useGps,
    refLatitude,
    refLongitude,
  ];

  const { rows } = await query(
    `WITH viewer AS (
       SELECT
         u.*,
         COALESCE($12::double precision, u.latitude) AS search_latitude,
         COALESCE($13::double precision, u.longitude) AS search_longitude
       FROM users u
       WHERE u.id = $1
     )
     SELECT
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
       u.latitude,
       u.longitude,
       p.url AS "photoUrl",
       COALESCE(tag_data.tags, ARRAY[]::text[]) AS tags,
       COALESCE(tag_data.common_tags, 0)::int AS "commonTags",
       CASE
         WHEN $11::boolean = true AND viewer.search_latitude IS NOT NULL AND u.latitude IS NOT NULL THEN
           6371 * acos(LEAST(1.0, GREATEST(-1.0,
             cos(radians(viewer.search_latitude)) * cos(radians(u.latitude))
             * cos(radians(u.longitude) - radians(viewer.search_longitude))
             + sin(radians(viewer.search_latitude)) * sin(radians(u.latitude))
           )))
       END AS distance_km,
       (
         COALESCE(tag_data.common_tags, 0) * 10
         + (u.fame_rating::float / 5)
         + CASE
             WHEN $11::boolean = true AND viewer.search_latitude IS NOT NULL AND u.latitude IS NOT NULL THEN
               GREATEST(0, 100 - (
                 6371 * acos(LEAST(1.0, GREATEST(-1.0,
                   cos(radians(viewer.search_latitude)) * cos(radians(u.latitude))
                   * cos(radians(u.longitude) - radians(viewer.search_longitude))
                   + sin(radians(viewer.search_latitude)) * sin(radians(u.latitude))
                 )))
               )) / 5
             ELSE 0
           END
       ) AS relevance_score
     FROM users u
     CROSS JOIN viewer
     LEFT JOIN photos p ON p.id = u.profile_photo_id
     LEFT JOIN LATERAL (
       SELECT
         array_agg(t.name ORDER BY t.name) AS tags,
         COUNT(*) FILTER (WHERE ut2.user_id IS NOT NULL)::int AS common_tags
       FROM user_tags ut
       JOIN tags t ON t.id = ut.tag_id
       LEFT JOIN user_tags ut2 ON ut2.tag_id = ut.tag_id AND ut2.user_id = viewer.id
       WHERE ut.user_id = u.id
     ) tag_data ON true
     WHERE u.id <> viewer.id
       AND u.is_verified = true
       AND u.gender IS NOT NULL
       AND u.birth_date IS NOT NULL
       AND u.profile_photo_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM likes l
         WHERE l.liker_id = viewer.id AND l.liked_id = u.id
       )
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
         WHERE (b.blocker_id = viewer.id AND b.blocked_id = u.id)
            OR (b.blocker_id = u.id AND b.blocked_id = viewer.id)
       )
       AND (
         viewer.sexual_preference = 'all'
         OR (viewer.sexual_preference = 'men' AND u.gender = 'male')
         OR (viewer.sexual_preference = 'women' AND u.gender = 'female')
         OR (viewer.sexual_preference = 'both' AND u.gender IN ('male', 'female'))
         OR viewer.gender IS NULL
       )
       AND (
         u.sexual_preference = 'all'
         OR (u.sexual_preference = 'men' AND viewer.gender = 'male')
         OR (u.sexual_preference = 'women' AND viewer.gender = 'female')
         OR (u.sexual_preference = 'both' AND viewer.gender IN ('male', 'female'))
         OR viewer.gender IS NULL
       )
       AND EXTRACT(YEAR FROM AGE(u.birth_date))::int BETWEEN $2 AND $3
       AND u.fame_rating BETWEEN $4 AND $5
       AND ($8::boolean = false OR u.is_online = true)
       AND (
         cardinality($7::text[]) = 0
         OR EXISTS (
           SELECT 1
           FROM user_tags ut
           JOIN tags t ON t.id = ut.tag_id
           WHERE ut.user_id = u.id AND t.name = ANY($7::text[])
         )
       )
       AND (
         $11::boolean = false
         OR viewer.search_latitude IS NULL OR u.latitude IS NULL
         OR (
           6371 * acos(LEAST(1.0, GREATEST(-1.0,
             cos(radians(viewer.search_latitude)) * cos(radians(u.latitude))
             * cos(radians(u.longitude) - radians(viewer.search_longitude))
             + sin(radians(viewer.search_latitude)) * sin(radians(u.latitude))
           ))) <= $6
         )
       )
     ORDER BY ${buildOrderBy(safeSort)}
     LIMIT $9 OFFSET $10`,
    params
  );

  const { rows: countRows } = await query(
    `WITH viewer AS (
       SELECT
         u.*,
         COALESCE($10::double precision, u.latitude) AS search_latitude,
         COALESCE($11::double precision, u.longitude) AS search_longitude
       FROM users u
       WHERE u.id = $1
     )
     SELECT COUNT(*)::int AS total
     FROM users u
     CROSS JOIN viewer
     WHERE u.id <> viewer.id
       AND u.is_verified = true
       AND u.gender IS NOT NULL
       AND u.birth_date IS NOT NULL
       AND u.profile_photo_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM likes l
         WHERE l.liker_id = viewer.id AND l.liked_id = u.id
       )
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
         WHERE (b.blocker_id = viewer.id AND b.blocked_id = u.id)
            OR (b.blocker_id = u.id AND b.blocked_id = viewer.id)
       )
       AND (
         viewer.sexual_preference = 'all'
         OR (viewer.sexual_preference = 'men' AND u.gender = 'male')
         OR (viewer.sexual_preference = 'women' AND u.gender = 'female')
         OR (viewer.sexual_preference = 'both' AND u.gender IN ('male', 'female'))
         OR viewer.gender IS NULL
       )
       AND (
         u.sexual_preference = 'all'
         OR (u.sexual_preference = 'men' AND viewer.gender = 'male')
         OR (u.sexual_preference = 'women' AND viewer.gender = 'female')
         OR (u.sexual_preference = 'both' AND viewer.gender IN ('male', 'female'))
         OR viewer.gender IS NULL
       )
       AND EXTRACT(YEAR FROM AGE(u.birth_date))::int BETWEEN $2 AND $3
       AND u.fame_rating BETWEEN $4 AND $5
       AND ($8::boolean = false OR u.is_online = true)
       AND (
         cardinality($7::text[]) = 0
         OR EXISTS (
           SELECT 1
           FROM user_tags ut
           JOIN tags t ON t.id = ut.tag_id
           WHERE ut.user_id = u.id AND t.name = ANY($7::text[])
         )
       )
       AND (
         $9::boolean = false
         OR viewer.search_latitude IS NULL OR u.latitude IS NULL
         OR (
           6371 * acos(LEAST(1.0, GREATEST(-1.0,
             cos(radians(viewer.search_latitude)) * cos(radians(u.latitude))
             * cos(radians(u.longitude) - radians(viewer.search_longitude))
             + sin(radians(viewer.search_latitude)) * sin(radians(u.latitude))
           ))) <= $6
         )
       )`,
    [
      viewerId,
      ageMin,
      ageMax,
      fameMinScore,
      fameMaxScore,
      maxDistance,
      tagList,
      onlineOnly,
      useGps,
      refLatitude,
      refLongitude,
    ]
  );

  return {
    profiles: rows,
    total: countRows[0]?.total ?? 0,
  };
}
