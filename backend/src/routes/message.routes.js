import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  conversationsHandler,
  unreadCountHandler,
  threadHandler,
  sendMessageHandler,
  markReadHandler,
} from '../controllers/message.controller.js';

const router = Router();

router.use(authenticate);

router.get('/conversations', conversationsHandler);
router.get('/unread-count', unreadCountHandler);
router.get('/:userId', threadHandler);
router.post('/:userId', sendMessageHandler);
router.patch('/:userId/read', markReadHandler);

export default router;
