import { Router } from 'express';
import { AdminVideoController } from './admin.video.controller.js';
import { AdminVideoService } from './admin.video.service.js';
import { AdminVideoRepository } from './admin.video.repository.js';
import { StorageService } from '../../../core/services/storage.service.js';
import { validate } from '../../../core/middleware/validate.middleware.js';
import { uploadThumbnail } from '../../../core/middleware/thumbnail-upload.middleware.js';
import { createVideoSchema, uploadVideoSchema, processVideoSchema, listVideosSchema } from './admin.video.schema.js';
import { authenticate, authorize } from '../../../core/middleware/auth.middleware.js';

const router = Router();

// Dependency Injection (Manual for now, or use ServiceFactory)
const repository = new AdminVideoRepository();
const storageService = new StorageService();
const service = new AdminVideoService(repository, storageService);
const controller = new AdminVideoController(service);

// Protect all admin routes
router.use(authenticate, authorize('ADMIN'));

/**
 * @swagger
 * tags:
 *   name: Admin-Video
 *   description: Video management for Admins
 */

/**
 * @swagger
 * /api/v1/admin/videos:
 *   post:
 *     summary: Create new video metadata
 *     tags: [Admin-Video]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *                 format: binary
 *               durationSeconds:
 *                 type: integer
 *               isSafe:
 *                 type: boolean
 *                 default: true
 *               sourceType:
 *                 type: string
 *                 enum: [OWN, EXTERNAL, SOCIAL]
 *                 default: OWN
 *     responses:
 *       201:
 *         description: Video created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post('/videos', uploadThumbnail.single('thumbnail'), controller.create);

/**
 * @swagger
 * /api/v1/admin/videos:
 *   get:
 *     summary: List all videos with pagination and search
 *     tags: [Admin-Video]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [CREATED, PROCESSING, READY, BLOCKED]
 *     responses:
 *       200:
 *         description: List of videos retrieved successfully
 */
router.get('/videos', validate(listVideosSchema), controller.list);

/**
 * @swagger
 * /api/v1/admin/videos/{id}:
 *   patch:
 *     summary: Update video metadata
 *     tags: [Admin-Video]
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               isSafe:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Video updated successfully
 *       404:
 *         description: Video not found
 */
router.patch('/videos/:id', uploadThumbnail.single('thumbnail'), controller.update);

/**
 * @swagger
 * /api/v1/admin/videos/{id}:
 *   delete:
 *     summary: Delete video and associated files
 *     tags: [Admin-Video]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Video deleted successfully
 *       404:
 *         description: Video not found
 */
router.delete('/videos/:id', controller.delete);

/**
 * @swagger
 * /api/v1/admin/videos/{id}/upload:
 *   post:
 *     summary: Get S3 upload URL
 *     tags: [Admin-Video]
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
 *             required:
 *               - contentType
 *             properties:
 *               contentType:
 *                 type: string
 *                 example: video/mp4
 *     responses:
 *       200:
 *         description: Upload URL generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 uploadUrl:
 *                   type: string
 *                 key:
 *                   type: string
 *       404:
 *         description: Video not found
 */
router.post('/videos/:id/upload', validate(uploadVideoSchema), controller.getUploadUrl);

/**
 * @swagger
 * /api/v1/admin/videos/{id}/process:
 *   post:
 *     summary: Mark video as uploaded/processing
 *     tags: [Admin-Video]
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
 *             required:
 *               - key
 *             properties:
 *               key:
 *                 type: string
 *               mode:
 *                 type: string
 *                 enum: [MP4_ONLY, HLS]
 *     responses:
 *       200:
 *         description: Video processed successfully
 *       404:
 *         description: Video not found
 */
router.post('/videos/:id/process', validate(processVideoSchema), controller.process);

export default router;
