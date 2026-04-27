import type { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service.js';
import { sendSuccess } from '../../../core/utils/response.js';

export class DashboardController {
    constructor(private service: DashboardService) {}

    getStats = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this.service.getDashboardData();
            sendSuccess(res, data);
        } catch (error) {
            next(error);
        }
    };
}
