import { Router } from 'express';
import { VideoController } from './video.controller.js';
import { VideoService } from './video.service.js';
import { VideoRepository } from './video.repository.js';
import { UserRepository } from '../user/user.repository.js';
import { StorageService } from '../../core/services/storage.service.js';
import { authenticate, authenticateOptional } from '../../core/middleware/auth.middleware.js';

const router = Router();

const repository = new VideoRepository();
const userRepository = new UserRepository();
const storageService = new StorageService();
const service = new VideoService(repository, storageService);
const controller = new VideoController(service, userRepository);

// Public or Protected? Req implies "Play button... if app installed, start playing".
// Usually app sends token if logged in, but might be public.
// I'll leave it public for now or optional auth? 
// The prompt says "user authentication has been done".
// "if user click play button... redirected to app... start playing".
// Implicitly it might be public if shared on social media.
// But `app.ts` usually mounts authenticated routes separately.
// I will NOT add `authenticate` middleware here based on "Deep Linking" usually being open.

/**
 * @swagger
 * tags:
 *   name: Video
 *   description: Public video playback
 */

/**
 * @swagger
 * /api/v1/videos/{id}:
 *   get:
 *     summary: Get video details and playback URL
 *     tags: [Video]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Video details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 playbackUrl:
 *                   type: string
 *                 title:
 *                   type: string
 *                 description:
 *                   type: string
 *                 thumbnailUrl:
 *                   type: string
 *                   nullable: true
 *                 shortCode:
 *                   type: string
 *                   nullable: true
 *       404:
 *         description: Video not found or not ready
 */
router.get('/:id', controller.getDetails);

/**
 * @swagger
 * /api/v1/videos/{id}/watch:
 *   post:
 *     summary: Record a watch event
 *     tags: [Video]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               platform:
 *                 type: string
 *                 enum: [ANDROID, IOS, WEB]
 *               watchedSeconds:
 *                 type: number
 *               completed:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Watch event recorded
 */
router.post('/:id/watch', authenticateOptional, controller.trackView);

export default router;
