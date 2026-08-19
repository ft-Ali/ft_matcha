import { asyncHandler } from '../utils/ApiError.js';
import { getClientIp } from '../utils/ip-geolocation.js';
import {
  getMyProfile,
  updateProfile,
  updateLocation,
  locateUserByIp,
  listTags,
  addUserTag,
  removeUserTag,
  uploadPhoto,
  removePhoto,
  setProfilePhoto,
  getViews,
  getLikes,
} from '../services/profile.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await getMyProfile(req.userId);
  res.json({ profile });
});

export const updateProfileHandler = asyncHandler(async (req, res) => {
  const profile = await updateProfile(req.userId, req.body);
  res.json({ message: 'Profil mis à jour', profile });
});

export const updateLocationHandler = asyncHandler(async (req, res) => {
  const profile = await updateLocation(req.userId, req.body);
  res.json({ message: 'Localisation mise à jour', profile });
});

export const locateByIpHandler = asyncHandler(async (req, res) => {
  const profile = await locateUserByIp(req.userId, getClientIp(req));
  res.json({ message: 'Localisation approximative enregistrée', profile });
});

export const getTagsHandler = asyncHandler(async (_req, res) => {
  const tags = await listTags();
  res.json({ tags });
});

export const addTagHandler = asyncHandler(async (req, res) => {
  const profile = await addUserTag(req.userId, req.body.name);
  res.json({ message: 'Tag ajouté', profile });
});

export const removeTagHandler = asyncHandler(async (req, res) => {
  const profile = await removeUserTag(req.userId, req.params.name);
  res.json({ message: 'Tag supprimé', profile });
});

export const uploadPhotoHandler = asyncHandler(async (req, res) => {
  const profile = await uploadPhoto(req.userId, req.file);
  res.status(201).json({ message: 'Photo ajoutée', profile });
});

export const deletePhotoHandler = asyncHandler(async (req, res) => {
  const profile = await removePhoto(req.userId, Number(req.params.id));
  res.json({ message: 'Photo supprimée', profile });
});

export const setProfilePhotoHandler = asyncHandler(async (req, res) => {
  const profile = await setProfilePhoto(req.userId, Number(req.params.id));
  res.json({ message: 'Photo de profil définie', profile });
});

export const getViewsHandler = asyncHandler(async (req, res) => {
  const views = await getViews(req.userId);
  res.json({ views });
});

export const getLikesHandler = asyncHandler(async (req, res) => {
  const likes = await getLikes(req.userId);
  res.json({ likes });
});
