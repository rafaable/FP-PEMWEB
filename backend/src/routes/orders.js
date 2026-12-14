import express from 'express';
import { authenticate } from '../middleware/auth.js';
import listRoutes from './orders/list.js';
import createRoutes from './orders/create.js';
import statusRoutes from './orders/status.js';
import paymentRoutes from './orders/payment.js';

const router = express.Router();

router.use(authenticate);
router.use(listRoutes);
router.use(createRoutes);
router.use(statusRoutes);
router.use(paymentRoutes);

export default router;
