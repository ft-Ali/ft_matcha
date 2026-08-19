import { ApiError } from '../utils/ApiError.js';
import { toFameDisplay } from './fame.service.js';
import { findUserById } from '../queries/profile.queries.js';
import { searchProfiles } from '../queries/discover.queries.js';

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

function formatLastSeen(isOnline, lastSeen) {
  if (isOnline) return 'En ligne';
  if (!lastSeen) return 'Hors ligne';

  const diffMs = Date.now() - new Date(lastSeen).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

function mapProfile(row, useGps = true) {
  return {
    id: row.id,
    username: row.username,
    firstName: row.firstName,
    lastName: row.lastName,
    displayName: `${row.firstName} ${row.lastName}`,
    age: calculateAge(row.birthDate),
    fameRating: toFameDisplay(row.fameScore),
    fameScore: row.fameScore,
    photoUrl: row.photoUrl,
    tags: row.tags || [],
    commonTags: row.commonTags,
    distance: useGps && row.distance_km != null ? Number(row.distance_km.toFixed(1)) : null,
    locationLabel: useGps
      ? ([row.neighborhood, row.city].filter(Boolean).join(', ') || null)
      : null,
    isOnline: row.isOnline,
    lastActive: formatLastSeen(row.isOnline, row.lastSeen),
  };
}

function parseNumber(value, fallback, { min, max } = {}) {
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  if (min != null && num < min) return min;
  if (max != null && num > max) return max;
  return num;
}

function parseTags(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
}

function parseOptionalNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}

export async function discoverProfiles(userId, queryParams) {
  const viewer = await findUserById(userId);
  if (!viewer) throw ApiError.notFound('Utilisateur introuvable');

  const refLatitude = parseOptionalNumber(queryParams.refLatitude);
  const refLongitude = parseOptionalNumber(queryParams.refLongitude);
  if ((refLatitude != null) !== (refLongitude != null)) {
    throw ApiError.badRequest('Coordonnées de recherche invalides');
  }

  const options = {
    ageMin: parseNumber(queryParams.ageMin, 18, { min: 18, max: 120 }),
    ageMax: parseNumber(queryParams.ageMax, 99, { min: 18, max: 120 }),
    fameMin: parseNumber(queryParams.fameMin, 0, { min: 0, max: 5 }),
    fameMax: parseNumber(queryParams.fameMax, 5, { min: 0, max: 5 }),
    maxDistance: parseNumber(queryParams.maxDistance, 100, { min: 1, max: 500 }),
    tags: parseTags(queryParams.tags),
    sortBy: queryParams.sortBy || 'relevance',
    onlineOnly: queryParams.onlineOnly === 'true' || queryParams.onlineOnly === true,
    useGps: queryParams.useGps !== 'false',
    refLatitude,
    refLongitude,
    page: parseNumber(queryParams.page, 1, { min: 1 }),
    limit: parseNumber(queryParams.limit, 24, { min: 1, max: 50 }),
  };

  if (options.ageMin > options.ageMax) {
    throw ApiError.badRequest('Tranche d\'âge invalide');
  }
  if (options.fameMin > options.fameMax) {
    throw ApiError.badRequest('Tranche de fame rating invalide');
  }

  const { profiles, total } = await searchProfiles(userId, options);

  return {
    profiles: profiles.map((row) => mapProfile(row, options.useGps)),
    total,
    page: options.page,
    limit: options.limit,
    sortBy: options.sortBy,
    viewerLocation: {
      city: options.useGps ? viewer.city : null,
      neighborhood: options.useGps ? viewer.neighborhood : null,
      latitude: options.useGps ? viewer.latitude : null,
      longitude: options.useGps ? viewer.longitude : null,
      locationConsent: viewer.location_consent,
      label: options.useGps
        ? ([viewer.neighborhood, viewer.city].filter(Boolean).join(', ') || null)
        : null,
      useGps: options.useGps,
    },
  };
}
