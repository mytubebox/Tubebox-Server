import { Router } from 'express';
import { AnalyticsController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';
import { AnalyticsRepository } from './analytics.repository.js';
import { UserRepository } from '../user/user.repository.js';
import { authenticateOptional } from '../../core/middleware/auth.middleware.js';

const router = Router();

const repository = new AnalyticsRepository();
const userRepository = new UserRepository();
const service = new AnalyticsService(repository);
const controller = new AnalyticsController(service,userRepository);

// Public or Protected? App calls this without login usually on first launch.
// So open.
/**
 * @swagger
 * tags:
 *   name: Analytics
 *   description: App Session and Deferred Matching
 */

/**
 * @swagger
 * /api/v1/analytics/app-session:
 *   post:
 *     summary: Register App Session and Match Deferred Link
 *     tags: [Analytics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fingerprint
 *             properties:
 *               fingerprint:
 *                 type: string
 *               platform:
 *                 type: string
 *                 enum: [ANDROID, IOS]
 *               isFirstInstall:
 *                 type: boolean
 *               appVersion:
 *                 type: string
 *     responses:
 *       200:
 *         description: Session tracked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 videoId:
 *                   type: string
 *                   description: Video ID to auto-play if matched
 *                 matched:
 *                   type: boolean
 */
router.post('/app-session', authenticateOptional, controller.appSession);

export default router;
