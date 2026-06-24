import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { searchHandler } from '../controllers/discover.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', searchHandler);

export default router;
