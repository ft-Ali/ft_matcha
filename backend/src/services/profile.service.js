import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from '../utils/ApiError.js';
import { validateEmail, validateName, sanitizeString } from '../utils/validation.js';
import { findUserByEmail } from '../queries/user.queries.js';
import {
  buildFullProfile,
  findUserById,
  updateUserProfile,
  updateUserLocation,
  updateFameRating,
  getProfileStats,
  getProfileViews,
  getLikesReceived,
} from '../queries/profile.queries.js';
import {
  countPhotosByUserId,
  createPhoto,
  deletePhoto,
  findPhotoById,
  setPhotoAsProfile,
  getFirstPhoto,
} from '../queries/photo.queries.js';
import {
  findOrCreateTag,
  addTagToUser,
  removeTagFromUser,
  getAllTags,
} from '../queries/tag.queries.js';
import { computeFameScore } from './fame.service.js';
import { reverseGeocode, stripHouseNumber, hasValidCoordinates } from '../utils/geocoding.js';
import { locateByIp } from '../utils/ip-geolocation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');

const VALID_GENDERS = ['male', 'female', 'non-binary', 'other'];
const VALID_PREFERENCES = ['men', 'women', 'both', 'all'];

export async function getMyProfile(userId) {
  const user = await findUserById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  const stats = await getProfileStats(userId);
  const score = computeFameScore({
    likesReceived: stats.likes_received,
    profileViews: stats.profile_views,
    matches: stats.matches_count,
  });

  if (user.fame_rating !== score) {
    await updateFameRating(userId, score);
    user.fame_rating = score;
  }

  return buildFullProfile(user);
}

export async function updateProfile(userId, data) {
  const fields = {};

  if (data.firstName !== undefined) fields.firstName = validateName(data.firstName, 'Prénom');
  if (data.lastName !== undefined) fields.lastName = validateName(data.lastName, 'Nom');
  if (data.email !== undefined) {
    const email = validateEmail(data.email);
    const existing = await findUserByEmail(email);
    if (existing && existing.id !== userId) {
      throw ApiError.conflict('Cette adresse email est déjà utilisée');
    }
    fields.email = email;
  }
  if (data.gender !== undefined) {
    if (data.gender === null || data.gender === '') {
      fields.gender = null;
    } else if (!VALID_GENDERS.includes(data.gender)) {
      throw ApiError.badRequest('Genre invalide');
    } else {
      fields.gender = data.gender;
    }
  }
  if (data.sexualPreference !== undefined) {
    if (!VALID_PREFERENCES.includes(data.sexualPreference)) {
      throw ApiError.badRequest('Préférence sexuelle invalide');
    }
    fields.sexualPreference = data.sexualPreference;
  }
  if (data.biography !== undefined) {
    const bio = sanitizeString(data.biography, 500);
    fields.biography = bio || null;
  }
  if (data.birthDate !== undefined) {
    if (data.birthDate === null || data.birthDate === '') {
      fields.birthDate = null;
    } else {
      const date = new Date(data.birthDate);
      if (Number.isNaN(date.getTime())) {
        throw ApiError.badRequest('Date de naissance invalide');
      }
      const age = (Date.now() - date.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      if (age < 18 || age > 120) {
        throw ApiError.badRequest('Vous devez avoir au moins 18 ans');
      }
      fields.birthDate = data.birthDate;
    }
  }

  const user = await updateUserProfile(userId, fields);
  return getMyProfile(userId);
}

export async function updateLocation(userId, data) {
  const existing = await findUserById(userId);
  if (!existing) throw ApiError.notFound('Utilisateur introuvable');

  const latitude = data.latitude !== undefined ? data.latitude : existing.latitude;
  const longitude = data.longitude !== undefined ? data.longitude : existing.longitude;
  let city = data.city !== undefined ? (data.city?.trim() || null) : existing.city;
  let neighborhood = data.neighborhood !== undefined
    ? (stripHouseNumber(data.neighborhood) || null)
    : existing.neighborhood;
  const locationConsent = data.locationConsent !== undefined
    ? Boolean(data.locationConsent)
    : existing.location_consent;

  const hasGps = hasValidCoordinates(latitude, longitude);
  const coordsUpdated = data.latitude !== undefined || data.longitude !== undefined;

  if (hasGps && (coordsUpdated || !city)) {
    const geo = await reverseGeocode(latitude, longitude);
    if (geo.city) city = geo.city;
    if (geo.neighborhood && !neighborhood) neighborhood = geo.neighborhood;
  }

  const hasManualLocation = Boolean(city || neighborhood);

  if (locationConsent && !hasGps) {
    throw ApiError.badRequest('Coordonnées GPS requises avec le consentement');
  }

  if (!locationConsent && !hasManualLocation && !hasGps) {
    throw ApiError.badRequest('Indiquez une ville ou activez le GPS');
  }

  const effectiveConsent = locationConsent && hasGps;

  await updateUserLocation(userId, {
    latitude: hasGps ? latitude : null,
    longitude: hasGps ? longitude : null,
    city,
    neighborhood,
    locationConsent: effectiveConsent,
  });

  return getMyProfile(userId);
}

export async function locateUserByIp(userId, ip) {
  const existing = await findUserById(userId);
  if (!existing) throw ApiError.notFound('Utilisateur introuvable');

  const geo = await locateByIp(ip);
  if (!geo) {
    throw ApiError.badRequest('Localisation par IP indisponible');
  }

  let { city } = geo;
  let neighborhood = null;
  if (!city) {
    const reverse = await reverseGeocode(geo.latitude, geo.longitude);
    city = reverse.city || geo.region || null;
    neighborhood = reverse.neighborhood || null;
  }

  await updateUserLocation(userId, {
    latitude: geo.latitude,
    longitude: geo.longitude,
    city,
    neighborhood,
    locationConsent: false,
  });

  return getMyProfile(userId);
}

export async function listTags() {
  return getAllTags();
}

export async function addUserTag(userId, tagName) {
  const name = tagName?.trim().toLowerCase();
  if (!name || name.length > 50 || !/^[a-z0-9_-]+$/.test(name)) {
    throw ApiError.badRequest('Tag invalide (lettres, chiffres, _ et - uniquement)');
  }

  const userTags = await findUserById(userId);
  if (!userTags) throw ApiError.notFound('Utilisateur introuvable');

  const tag = await findOrCreateTag(name);
  await addTagToUser(userId, tag.id);

  return getMyProfile(userId);
}

export async function removeUserTag(userId, tagName) {
  const removed = await removeTagFromUser(userId, tagName);
  if (!removed) throw ApiError.notFound('Tag introuvable sur ce profil');
  return getMyProfile(userId);
}

export async function uploadPhoto(userId, file) {
  if (!file) throw ApiError.badRequest('Aucun fichier fourni');

  const count = await countPhotosByUserId(userId);
  if (count >= 5) throw ApiError.badRequest('Maximum 5 photos autorisées');

  const isFirst = count === 0;
  const url = `/uploads/${file.filename}`;
  try {
    const photo = await createPhoto(userId, url, isFirst);
    if (isFirst) {
      await setPhotoAsProfile(photo.id, userId);
    }
  } catch (error) {
    await fs.unlink(path.join(UPLOADS_DIR, file.filename)).catch(() => {});
    throw error;
  }

  return getMyProfile(userId);
}

export async function removePhoto(userId, photoId) {
  const photo = await findPhotoById(photoId, userId);
  if (!photo) throw ApiError.notFound('Photo introuvable');

  await deletePhoto(photoId, userId);

  try {
    const filename = path.basename(photo.url);
    await fs.unlink(path.join(UPLOADS_DIR, filename));
  } catch {
    // fichier déjà absent
  }

  const user = await findUserById(userId);
  if (user.profile_photo_id === photoId) {
    const next = await getFirstPhoto(userId);
    if (next) {
      await setPhotoAsProfile(next.id, userId);
    }
  }

  return getMyProfile(userId);
}

export async function setProfilePhoto(userId, photoId) {
  const photo = await setPhotoAsProfile(photoId, userId);
  if (!photo) throw ApiError.notFound('Photo introuvable');
  return getMyProfile(userId);
}

export async function getViews(userId) {
  return getProfileViews(userId);
}

export async function getLikes(userId) {
  return getLikesReceived(userId);
}
