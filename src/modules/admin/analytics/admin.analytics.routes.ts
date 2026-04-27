import { Router } from 'express';
import { AdminAnalyticsController } from './admin.analytics.controller.js';
import { AdminAnalyticsService } from './admin.analytics.service.js';
import { AdminAnalyticsRepository } from './admin.analytics.repository.js';
import { authenticate, authorize } from '../../../core/middleware/auth.middleware.js';

const router = Router();

const repository = new AdminAnalyticsRepository();
const service = new AdminAnalyticsService(repository);
const controller = new AdminAnalyticsController(service);

router.use(authenticate, authorize('ADMIN'));

/**
 * @swagger
 * /api/v1/admin/analytics/overview:
 *   get:
 *     summary: Get admin analytics overview
 *     tags: [Admin-Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics overview
 */
router.get('/overview', controller.getOverview);

export default router;
