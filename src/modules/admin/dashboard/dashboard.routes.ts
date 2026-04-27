import { Router } from 'express';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardRepository } from './dashboard.repository.js';
import { authenticate, authorize } from '../../../core/middleware/auth.middleware.js';

const router = Router();

const repository = new DashboardRepository();
const service = new DashboardService(repository);
const controller = new DashboardController(service);

router.use(authenticate, authorize('ADMIN'));

/**
 * @swagger
 * /api/v1/admin/dashboard/stats:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Admin-Dashboard]
 *     responses:
 *       200:
 *         description: Dashboard stats
 */
router.get('/stats', controller.getStats);

export default router;
