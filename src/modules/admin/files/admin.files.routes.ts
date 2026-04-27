import { Router } from 'express';
import { AdminFilesController } from './admin.files.controller.js';
import { AdminFilesService } from './admin.files.service.js';
import { authenticate, authorize } from '../../../core/middleware/auth.middleware.js';
import { uploadThumbnail } from '../../../core/middleware/thumbnail-upload.middleware.js';

const router = Router();

const service = new AdminFilesService();
const controller = new AdminFilesController(service);

router.use(authenticate, authorize('ADMIN'));

/**
 * @swagger
 * /api/v1/admin/files/status:
 *   get:
 *     summary: Get status of media files (missing thumbnails)
 *     tags: [Admin-Files]
 */
router.get('/status', controller.getMediaStatus);

/**
 * @swagger
 * /api/v1/admin/files/thumbnail/{videoId}:
 *   post:
 *     summary: Re-upload thumbnail for a video
 *     tags: [Admin-Files]
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: path
 *         name: videoId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               thumbnail:
 *                 type: string
 *                 format: binary
 */
router.post('/thumbnail/:videoId', uploadThumbnail.single('thumbnail'), controller.reuploadThumbnail);

export default router;
