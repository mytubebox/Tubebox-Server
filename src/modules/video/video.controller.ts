import type { Request, Response, NextFunction } from 'express';
import { VideoService } from './video.service.js';
import { sendSuccess } from '../../core/utils/response.js';
import logger from '../../config/logger.js';
import type { AuthRequest } from '../../core/middleware/auth.middleware.js';
import { Platform } from '@prisma/client';
import { UserRepository } from '../user/user.repository.js';

export class VideoController {
    constructor(
        private service: VideoService,
        private userRepository: UserRepository
    ) { }

    getDetails = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            logger.info(`VideoController.getDetails called for ${id}`);
            const result = await this.service.getVideoDetails(id as string);
            sendSuccess(res, result);
        } catch (error) {
            next(error);
        }
    };

    trackView = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const { platform, watchedSeconds, completed } = req.body;
            const authReq = req as AuthRequest;
            
            let userId: number | null = null;
            if (authReq.user?.id) {
                const user = await this.userRepository.findByUuid(authReq.user.id);
                if (user) {
                    userId = user.id;
                }
            }

            await this.service.recordWatchEvent(
                id as string,
                userId,
                platform as Platform || Platform.WEB,
                watchedSeconds || 0,
                completed || false
            );

            sendSuccess(res, { message: 'View recorded' });
        } catch (error) {
            next(error);
        }
    };
}
