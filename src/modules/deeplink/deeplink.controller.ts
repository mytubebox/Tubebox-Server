import type { Request, Response, NextFunction } from 'express';
import { DeepLinkService } from './deeplink.service.js';
import { sendSuccess } from '../../core/utils/response.js';
import logger from '../../config/logger.js';

export class DeepLinkController {
  constructor(private service: DeepLinkService) { }

  generate = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { videoId } = req.body;
      logger.info(`DeepLinkController.generate called for video ${videoId}`);
      const result = await this.service.generateLink(videoId);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };

  resolve = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { shortCode } = req.params;
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const ua = req.headers['user-agent'] || 'unknown';
      const referrer = req.headers.referer;

      logger.info(`DeepLinkController.resolve called for ${shortCode}`);
      const result = await this.service.resolveDeepLink(shortCode as string, String(ip), String(ua), referrer);

      logger.info(`DeepLinkController.resolve returning JSON for ${shortCode}`);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };
}
