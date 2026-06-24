import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  listHandler,
  unreadCountHandler,
  markReadHandler,
  markAllReadHandler,
} from '../controllers/notification.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listHandler);
router.get('/unread-count', unreadCountHandler);
router.patch('/read-all', markAllReadHandler);
router.patch('/:id/read', markReadHandler);

export default router;
