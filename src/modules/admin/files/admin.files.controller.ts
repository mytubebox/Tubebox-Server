import type { Request, Response, NextFunction } from 'express';
import { AdminFilesService } from './admin.files.service.js';
import { sendSuccess } from '../../../core/utils/response.js';
import { AppError } from '../../../core/errors/app-error.js';

export class AdminFilesController {
    constructor(private service: AdminFilesService) {}

    getMediaStatus = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.service.scanMediaStatus();
            sendSuccess(res, result);
        } catch (error) {
            next(error);
        }
    };

    reuploadThumbnail = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { videoId } = req.params;
            const file = req.file;

            if (!file) {
                throw new AppError('No file uploaded', 400);
            }

            const result = await this.service.reuploadThumbnail(videoId as string, file);
            sendSuccess(res, result);
        } catch (error) {
            next(error);
        }
    };
}
