import type { Request, Response, NextFunction } from 'express';
import { AdminAnalyticsService } from './admin.analytics.service.js';
import { sendSuccess } from '../../../core/utils/response.js';

export class AdminAnalyticsController {
    constructor(private service: AdminAnalyticsService) {}

    getOverview = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.service.getOverview();
            sendSuccess(res, data);
        } catch (error) {
            next(error);
        }
    };
}
