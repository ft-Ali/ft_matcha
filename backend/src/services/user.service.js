import { ApiError } from '../utils/ApiError.js';
import { isGenderCompatible } from '../utils/matching.js';
import { findUserById } from '../queries/profile.queries.js';
import { findPublicUserById, buildPublicProfile } from '../queries/user-profile.queries.js';
import {
  getRelationship,
  getBlockStatus,
  recordVisit,
  hasLiked,
  createLike,
  deleteLike,
  isMatch,
  createBlock,
  deleteBlock,
  createReport,
  getSentLikes,
  getMatches,
} from '../queries/interaction.queries.js';
import { notify } from './notification.service.js';
import { getProfileStats, updateFameRating } from '../queries/profile.queries.js';
import { computeFameScore } from './fame.service.js';

function formatLastSeen(isOnline, lastSeen) {
  if (isOnline) return 'En ligne';
  if (!lastSeen) return 'Hors ligne';
  const diffMs = Date.now() - new Date(lastSeen).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  return `Il y a ${Math.floor(hours / 24)}j`;
}

function mapListUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: `${row.firstName} ${row.lastName}`,
    age: row.birthDate ? calculateAge(row.birthDate) : null,
    fameRating: Number((row.fameScore / 20).toFixed(1)),
    photoUrl: row.photoUrl,
    biography: row.biography,
    locationLabel: [row.neighborhood, row.city].filter(Boolean).join(', ') || null,
    isOnline: row.isOnline,
    lastActive: formatLastSeen(row.isOnline, row.lastSeen),
    likedAt: row.likedAt,
    matchedAt: row.matchedAt,
    isMatch: row.isMatch ?? true,
  };
}

function calculateAge(birthDate) {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

async function refreshFameRating(userId) {
  try {
    const stats = await getProfileStats(userId);
    const score = computeFameScore({
      likesReceived: stats.likes_received,
      profileViews: stats.profile_views,
      matches: stats.matches_count,
    });
    await updateFameRating(userId, score);
  } catch (err) {
    console.error('refreshFameRating failed:', err);
  }
}

async function safeNotify(userId, fromUserId, type) {
  try {
    await notify(userId, fromUserId, type);
  } catch (err) {
    console.error(`notify ${type} failed:`, err);
  }
}

async function assertCanInteract(viewerId, targetId) {
  if (viewerId === targetId) {
    throw ApiError.badRequest('Action impossible sur votre propre profil');
  }

  const target = await findPublicUserById(targetId);
  if (!target) {
    throw ApiError.notFound('Profil introuvable');
  }

  const block = await getBlockStatus(viewerId, targetId);
  if (block.blockedByMe || block.blockedMe) {
    throw ApiError.forbidden('Profil inaccessible');
  }

  const viewer = await findUserById(viewerId);
  if (!isGenderCompatible(viewer, target)) {
    throw ApiError.forbidden('Profil incompatible avec vos préférences');
  }

  return target;
}

export async function getUserProfile(viewerId, targetId) {
  if (viewerId === targetId) {
    throw ApiError.badRequest('Utilisez /api/profile/me pour votre propre profil');
  }

  const block = await getBlockStatus(viewerId, targetId);
  if (block.blockedByMe || block.blockedMe) {
    throw ApiError.notFound('Profil introuvable');
  }

  const target = await findPublicUserById(targetId);
  if (!target) {
    throw ApiError.notFound('Profil introuvable');
  }

  const viewer = await findUserById(viewerId);
  const relationship = await getRelationship(viewerId, targetId);
  const profile = await buildPublicProfile(target, viewer);

  const isNewVisit = await recordVisit(viewerId, targetId);
  if (isNewVisit) {
    await safeNotify(targetId, viewerId, 'view');
    await refreshFameRating(targetId);
  }

  return {
    profile,
    relationship: {
      hasLiked: relationship.hasLiked,
      likedMe: relationship.likedMe,
      isMatch: relationship.isMatch,
      blockedByMe: relationship.blockedByMe,
    },
  };
}

export async function likeUser(viewerId, targetId) {
  await assertCanInteract(viewerId, targetId);

  const viewer = await findUserById(viewerId);
  if (!viewer?.profile_photo_id) {
    throw ApiError.badRequest('Ajoutez une photo de profil pour pouvoir liker');
  }

  const alreadyLiked = await hasLiked(viewerId, targetId);
  if (alreadyLiked) {
    return { isMatch: await isMatch(viewerId, targetId), alreadyLiked: true };
  }

  await createLike(viewerId, targetId);
  await safeNotify(targetId, viewerId, 'like');
  await refreshFameRating(targetId);

  const matched = await isMatch(viewerId, targetId);
  if (matched) {
    await safeNotify(targetId, viewerId, 'match');
    await safeNotify(viewerId, targetId, 'match');
    await refreshFameRating(viewerId);
  }

  return { isMatch: matched, alreadyLiked: false };
}

export async function unlikeUser(viewerId, targetId) {
  await assertCanInteract(viewerId, targetId);

  const removed = await deleteLike(viewerId, targetId);
  if (removed) {
    await safeNotify(targetId, viewerId, 'unlike');
    await refreshFameRating(targetId);
  }

  return { removed };
}

export async function blockUser(viewerId, targetId) {
  if (viewerId === targetId) {
    throw ApiError.badRequest('Impossible de vous bloquer vous-même');
  }

  const target = await findUserById(targetId);
  if (!target) throw ApiError.notFound('Utilisateur introuvable');

  await createBlock(viewerId, targetId);
  return { blocked: true };
}

export async function unblockUser(viewerId, targetId) {
  const removed = await deleteBlock(viewerId, targetId);
  if (!removed) throw ApiError.notFound('Blocage introuvable');
  return { unblocked: true };
}

export async function reportUser(viewerId, targetId, reason) {
  if (viewerId === targetId) {
    throw ApiError.badRequest('Impossible de vous signaler vous-même');
  }

  const target = await findUserById(targetId);
  if (!target) throw ApiError.notFound('Utilisateur introuvable');

  await createReport(viewerId, targetId, reason?.trim() || null);
  return { reported: true };
}

export async function listSentLikes(userId) {
  const rows = await getSentLikes(userId);
  return rows.map(mapListUser);
}

export async function listMatches(userId) {
  const rows = await getMatches(userId);
  return rows.map(mapListUser);
}
