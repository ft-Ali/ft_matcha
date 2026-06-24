import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import {
  SEED_EMAIL_DOMAIN,
  SEED_PASSWORD,
  TAGS,
  FIRST_NAMES_MALE,
  FIRST_NAMES_FEMALE,
  FIRST_NAMES_OTHER,
  LAST_NAMES,
  BIOS,
  LOCATIONS,
  pick,
  pickMany,
  randomBirthDate,
  jitterCoord,
} from './seed-data.js';

const DEFAULT_COUNT = 500;

async function countSeedUsers(client) {
  const { rows } = await client.query(
    `SELECT COUNT(*)::int AS count FROM users WHERE email LIKE $1`,
    [`%@${SEED_EMAIL_DOMAIN}`]
  );
  return rows[0].count;
}

async function clearSeedUsers(client) {
  await client.query(`DELETE FROM users WHERE email LIKE $1`, [`%@${SEED_EMAIL_DOMAIN}`]);
}

async function ensureTags(client) {
  for (const name of TAGS) {
    await client.query(
      `INSERT INTO tags (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [name]
    );
  }
  const { rows } = await client.query(`SELECT id, name FROM tags WHERE name = ANY($1)`, [TAGS]);
  return rows;
}

function buildGenderProfile() {
  const roll = Math.random();
  if (roll < 0.48) {
    return { gender: 'male', firstName: pick(FIRST_NAMES_MALE), preference: pick(['women', 'both', 'both', 'all']) };
  }
  if (roll < 0.96) {
    return { gender: 'female', firstName: pick(FIRST_NAMES_FEMALE), preference: pick(['men', 'both', 'both', 'all']) };
  }
  return { gender: pick(['non-binary', 'other']), firstName: pick(FIRST_NAMES_OTHER), preference: 'all' };
}

function photoUrl(index, slot = 0) {
  const img = ((index + slot) % 70) + 1;
  return `https://i.pravatar.cc/400?img=${img}`;
}

async function createSeedUser(client, index, passwordHash, tagRows) {
  const num = String(index).padStart(4, '0');
  const username = `seed${num}`;
  const email = `seed${num}@${SEED_EMAIL_DOMAIN}`;
  const { gender, firstName, preference } = buildGenderProfile();
  const lastName = pick(LAST_NAMES);
  const location = pick(LOCATIONS);
  const latitude = jitterCoord(location.lat);
  const longitude = jitterCoord(location.lng);
  const isOnline = Math.random() < 0.25;

  const { rows: userRows } = await client.query(
    `INSERT INTO users (
       email, username, last_name, first_name, password_hash,
       is_verified, gender, sexual_preference, biography, birth_date,
       latitude, longitude, city, neighborhood, location_consent,
       is_online, fame_rating
     ) VALUES ($1, $2, $3, $4, $5, TRUE, $6, $7, $8, $9, $10, $11, $12, $13, TRUE, $14, 0)
     RETURNING id`,
    [
      email,
      username,
      lastName,
      firstName,
      passwordHash,
      gender,
      preference,
      pick(BIOS),
      randomBirthDate(20, 42),
      latitude,
      longitude,
      location.city,
      location.neighborhood,
      isOnline,
    ]
  );

  const userId = userRows[0].id;

  const { rows: photoRows } = await client.query(
    `INSERT INTO photos (user_id, url, is_profile) VALUES ($1, $2, TRUE) RETURNING id`,
    [userId, photoUrl(index)]
  );

  await client.query(
    `UPDATE users SET profile_photo_id = $1 WHERE id = $2`,
    [photoRows[0].id, userId]
  );

  if (Math.random() < 0.35) {
    await client.query(
      `INSERT INTO photos (user_id, url, is_profile) VALUES ($1, $2, FALSE)`,
      [userId, photoUrl(index, 1)]
    );
  }

  const userTags = pickMany(tagRows, 2, 5);
  for (const tag of userTags) {
    await client.query(
      `INSERT INTO user_tags (user_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, tag.id]
    );
  }

  return userId;
}

async function seedLikes(client, userIds) {
  const pairs = [];
  for (const likerId of userIds) {
    const targets = pickMany(userIds.filter((id) => id !== likerId), 10, 25);
    for (const likedId of targets) {
      pairs.push([likerId, likedId]);
    }
  }

  const chunkSize = 200;
  for (let i = 0; i < pairs.length; i += chunkSize) {
    const chunk = pairs.slice(i, i + chunkSize);
    const placeholders = chunk.map((_, idx) => `($${idx * 2 + 1}, $${idx * 2 + 2})`).join(', ');
    const values = chunk.flat();
    await client.query(
      `INSERT INTO likes (liker_id, liked_id) VALUES ${placeholders} ON CONFLICT DO NOTHING`,
      values
    );
  }
}

async function refreshFameRatings(client) {
  await client.query(
    `UPDATE users u
     SET fame_rating = LEAST(100, sub.score)
     FROM (
       SELECT
         u2.id,
         (
           COALESCE(lr.cnt, 0) * 5
           + COALESCE(v.cnt, 0)
           + COALESCE(m.cnt, 0) * 10
         )::int AS score
       FROM users u2
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS cnt FROM likes WHERE liked_id = u2.id
       ) lr ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS cnt FROM visits WHERE visited_id = u2.id
       ) v ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS cnt
         FROM likes l1
         JOIN likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
         WHERE l1.liker_id = u2.id
       ) m ON true
       WHERE u2.email LIKE $1
     ) sub
     WHERE u.id = sub.id`,
    [`%@${SEED_EMAIL_DOMAIN}`]
  );
}

async function seed() {
  const force = process.argv.includes('--force');
  const countArg = process.argv.find((arg) => arg.startsWith('--count='));
  const count = countArg ? parseInt(countArg.split('=')[1], 10) : DEFAULT_COUNT;

  if (Number.isNaN(count) || count < 1 || count > 2000) {
    throw new Error('Nombre de profils invalide (1-2000)');
  }

  const client = await pool.connect();

  try {
    const existing = await countSeedUsers(client);
    if (existing > 0 && !force) {
      console.log(`${existing} profils seed déjà en base. Lancez avec --force pour regénérer.`);
      return;
    }

    if (force && existing > 0) {
      console.log(`Suppression de ${existing} anciens profils seed...`);
      await clearSeedUsers(client);
    }

    console.log(`Génération de ${count} profils seed...`);
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
    const tagRows = await ensureTags(client);
    const userIds = [];

    await client.query('BEGIN');

    for (let i = 1; i <= count; i += 1) {
      const userId = await createSeedUser(client, i, passwordHash, tagRows);
      userIds.push(userId);
      if (i % 50 === 0 || i === count) {
        console.log(`  ${i}/${count} profils créés`);
      }
    }

    console.log('Génération des likes...');
    await seedLikes(client, userIds);

    console.log('Calcul des fame ratings...');
    await refreshFameRatings(client);

    await client.query('COMMIT');

    console.log('');
    console.log('Seed terminé.');
    console.log(`  Profils : ${count}`);
    console.log(`  Email   : seed0001@${SEED_EMAIL_DOMAIN} … seed${String(count).padStart(4, '0')}@${SEED_EMAIL_DOMAIN}`);
    console.log(`  Mot de passe commun : ${SEED_PASSWORD}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error('Echec du seed :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
