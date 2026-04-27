import { Router } from 'express';
import { DeepLinkController } from './deeplink.controller.js';
import { DeepLinkService } from './deeplink.service.js';
import { DeepLinkRepository } from './deeplink.repository.js';
import { AdminVideoRepository } from '../admin/video/admin.video.repository.js';

const router = Router();

const repository = new DeepLinkRepository();
const videoRepository = new AdminVideoRepository();
const service = new DeepLinkService(repository, videoRepository);
const controller = new DeepLinkController(service);

/**
 * @swagger
 * tags:
 *   name: DeepLink
 *   description: Deep Linking and Redirection
 */

/**
 * @swagger
 * /api/v1/deeplinks/{shortCode}:
 *   get:
 *     summary: Web Landing Page for Deep Link
 *     tags: [DeepLink]
 *     parameters:
 *       - in: path
 *         name: shortCode
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Deep Link Data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 link:
 *                   type: object
 *                   properties:
 *                     deeplink:
 *                       type: string
 *                 content:
 *                   type: object
 *                   properties:
 *                     type:
 *                       type: string
 *                       example: video
 *                     id:
 *                       type: string
 *                     isSafe:
 *                       type: boolean
 *                     title:
 *                       type: string
 *                     description:
 *                       type: string
 *                     thumbnail:
 *                       type: string
 *                 platforms:
 *                   type: object
 *                   properties:
 *                     android:
 *                       type: object
 *                       properties:
 *                         packageName:
 *                           type: string
 *                         storeUrl:
 *                           type: string
 *                     ios:
 *                       type: object
 *                       properties:
 *                         bundleId:
 *                           type: string
 *                         storeUrl:
 *                           type: string
 *       404:
 *         description: Link not found
 */
router.get('/:shortCode', controller.resolve);

/**
 * @swagger
 * /api/v1/deeplinks/generate:
 *   post:
 *     summary: Generate a short deep link
 *     tags: [DeepLink]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - videoId
 *             properties:
 *               videoId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Link generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 shortCode:
 *                   type: string
 *                 url:
 *                   type: string
 */
router.post('/generate', controller.generate);

export default router;
