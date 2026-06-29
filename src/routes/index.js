import { Router } from 'express';
import authRoutes from './authRoutes.js';
import { getHealth } from '../controllers/healthController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/health', asyncHandler(getHealth));
router.use('/auth', authRoutes);

export default router;
