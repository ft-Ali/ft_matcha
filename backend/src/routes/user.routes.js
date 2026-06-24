import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  getProfileHandler,
  likeHandler,
  unlikeHandler,
  blockHandler,
  unblockHandler,
  reportHandler,
  sentLikesHandler,
  matchesHandler,
} from '../controllers/user.controller.js';

const router = Router();

router.use(authenticate);

router.get('/likes/sent', sentLikesHandler);
router.get('/matches', matchesHandler);

router.get('/:id', getProfileHandler);
router.post('/:id/like', likeHandler);
router.delete('/:id/like', unlikeHandler);
router.post('/:id/block', blockHandler);
router.delete('/:id/block', unblockHandler);
router.post('/:id/report', reportHandler);

export default router;
