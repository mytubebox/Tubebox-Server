import type { Request, Response, NextFunction } from 'express';
import { AdminVideoService } from './admin.video.service.js';
import { sendSuccess } from '../../../core/utils/response.js';
import { listVideosSchema, createVideoSchema } from './admin.video.schema.js';
import logger from '../../../config/logger.js';

export class AdminVideoController {
    constructor(private service: AdminVideoService) { }

    create = async (req: Request, res: Response, next: NextFunction) => {
        try {
            logger.info('AdminVideoController.create called');
            const raw = (req.body as any)?.data ? JSON.parse((req.body as any).data) : req.body;
            const payload = {
                title: raw.title as string,
                description: raw.description as string | undefined,
                sourceType: (raw.sourceType as any) || 'OWN',
                durationSeconds: raw.durationSeconds !== undefined ? parseInt(raw.durationSeconds, 10) : undefined,
                isSafe: raw.isSafe !== undefined ? (raw.isSafe === true || raw.isSafe === 'true') : true,
            };
            createVideoSchema.parse({ body: payload });
            const video = await this.service.createVideo(payload, req.file as Express.Multer.File | undefined);
            sendSuccess(res, video, 'Video created', 201);
        } catch (error) {
            next(error);
        }
    };

    update = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            logger.info(`AdminVideoController.update called for video ${id}`);
            
            // Handle multipart/form-data or JSON
            let raw = req.body;
            if (req.is('multipart/form-data')) {
                 if (req.body.data) {
                     raw = JSON.parse(req.body.data);
                 }
            }

            // Sanitization and Type Conversion
            const payload: any = {};
            
            if (raw.title !== undefined) payload.title = raw.title;
            if (raw.description !== undefined) payload.description = raw.description;
            
            if (raw.isSafe !== undefined) {
                payload.isSafe = typeof raw.isSafe === 'string' ? (raw.isSafe === 'true') : !!raw.isSafe;
            }
            
            if (raw.durationSeconds !== undefined && raw.durationSeconds !== null && raw.durationSeconds !== '') {
                payload.durationSeconds = typeof raw.durationSeconds === 'string' 
                    ? parseInt(raw.durationSeconds, 10) 
                    : raw.durationSeconds;
            }

            const result = await this.service.updateVideo(id as string, payload, req.file as Express.Multer.File | undefined);
            sendSuccess(res, result, 'Video updated successfully');
        } catch (error) {
            next(error);
        }
    };

    delete = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            logger.info(`AdminVideoController.delete called for video ${id}`);
            await this.service.deleteVideo(id as string);
            sendSuccess(res, null, 'Video deleted successfully');
        } catch (error) {
            next(error);
        }
    };

    getUploadUrl = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const { contentType } = req.body;
            logger.info(`AdminVideoController.getUploadUrl called for video ${id}`);
            const result = await this.service.getUploadUrl(id as string, contentType as string);
            sendSuccess(res, result);
        } catch (error) {
            next(error);
        }
    };

    process = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const { mode, key } = req.body;
            logger.info(`AdminVideoController.process called for video ${id}`);
            const result = await this.service.processVideo(id as string, key as string, mode);
            sendSuccess(res, result);
        } catch (error) {
            next(error);
        }
    };

    list = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { query } = listVideosSchema.parse({ query: req.query });
            const { page, limit, search, status } = query;
            logger.info(`AdminVideoController.list called: page=${page}, limit=${limit}`);

            const { total, videos } = await this.service.listVideos({
                page,
                limit,
                search,
                status,
            });

            sendSuccess(res, videos, 'Videos retrieved successfully', 200, {
                totalElements: total,
                size: limit,
                page,
            });
        } catch (error) {
            next(error);
        }
    };
}
