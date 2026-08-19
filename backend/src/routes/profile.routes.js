import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middlewares/auth.js';
import { uploadPhoto } from '../middlewares/upload.js';
import { ApiError } from '../utils/ApiError.js';
import {
  getProfile,
  updateProfileHandler,
  updateLocationHandler,
  locateByIpHandler,
  getTagsHandler,
  addTagHandler,
  removeTagHandler,
  uploadPhotoHandler,
  deletePhotoHandler,
  setProfilePhotoHandler,
  getViewsHandler,
  getLikesHandler,
} from '../controllers/profile.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', getProfile);
router.put('/me', updateProfileHandler);
router.put('/location', updateLocationHandler);
router.post('/location/ip', locateByIpHandler);

router.get('/tags', getTagsHandler);
router.post('/tags', addTagHandler);
router.delete('/tags/:name', removeTagHandler);

router.post('/photos', (req, res, next) => {
  uploadPhoto(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        return next(ApiError.badRequest('Fichier trop volumineux (max 5 Mo)'));
      }
      return next(ApiError.badRequest(err.message || 'Erreur lors de l\'upload'));
    }
    next();
  });
}, uploadPhotoHandler);

router.delete('/photos/:id', deletePhotoHandler);
router.patch('/photos/:id/profile', setProfilePhotoHandler);

router.get('/views', getViewsHandler);
router.get('/likes-received', getLikesHandler);

export default router;
