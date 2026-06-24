import { asyncHandler } from '../utils/ApiError.js';
import {
  getUserProfile,
  likeUser,
  unlikeUser,
  blockUser,
  unblockUser,
  reportUser,
  listSentLikes,
  listMatches,
} from '../services/user.service.js';

export const getProfileHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  if (Number.isNaN(targetId)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const result = await getUserProfile(req.userId, targetId);
  res.json(result);
});

export const likeHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  const result = await likeUser(req.userId, targetId);
  res.json({
    message: result.isMatch ? 'C\'est un match !' : 'Profil liké',
    ...result,
  });
});

export const unlikeHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  const result = await unlikeUser(req.userId, targetId);
  res.json({ message: 'Like retiré', ...result });
});

export const blockHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  await blockUser(req.userId, targetId);
  res.json({ message: 'Utilisateur bloqué' });
});

export const unblockHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  await unblockUser(req.userId, targetId);
  res.json({ message: 'Utilisateur débloqué' });
});

export const reportHandler = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  await reportUser(req.userId, targetId, req.body.reason);
  res.json({ message: 'Signalement enregistré' });
});

export const sentLikesHandler = asyncHandler(async (req, res) => {
  const likes = await listSentLikes(req.userId);
  res.json({ likes });
});

export const matchesHandler = asyncHandler(async (req, res) => {
  const matches = await listMatches(req.userId);
  res.json({ matches });
});
