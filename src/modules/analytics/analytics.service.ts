import { AnalyticsRepository } from './analytics.repository.js';
import { AppError } from '../../core/errors/app-error.js';
import logger from '../../config/logger.js';

export class AnalyticsService {
    constructor(
        private repository: AnalyticsRepository
    ) { }

    async trackAppSession(data: {
        fingerprint: string;
        ipAddress: string;
        userAgent: string;
        platform: 'ANDROID' | 'IOS';
        appVersion?: string;
        userId?: number;
        isFirstInstall: boolean;
    }) {
        let userId = data.userId;
    
        logger.info(`Tracking App Session: fingerprint=${data.fingerprint}, firstInstall=${data.isFirstInstall}, userId=${userId}`);

        // 1. Create or Find Device (Simplification: always create new for tracking stats? Or upsert?)
        // For now, create new Device record for each 'Device' entity seen, duplicates allowed for fingerprint?
        // Requirement says "devices table".
        const device = await this.repository.createDevice({
            platform: data.platform,
            fingerprint: data.fingerprint,
            appVersion: data.appVersion,
            userId,
        });

        let matchedVideoId: bigint | undefined = undefined;
        let matchedVideoUuid: string | undefined = undefined;

        // 2. If First Install, try to match WebSession
        if (data.isFirstInstall) {
            logger.info('First install detected, attempting IP-based match (30min window)...');
            // Find matches with same IP in last 30 minutes
            const matches = await this.repository.findRecentWebSessions(data.ipAddress, undefined);
            if (matches.length > 0) {
                // Take the most recent one
                const match = matches[0]!;
                matchedVideoId = match.deepLink.videoId;
                matchedVideoUuid = match.deepLink.video.uuid;
                logger.info(`IP MATCH FOUND! VideoId: ${matchedVideoId}, UUID: ${matchedVideoUuid}`);
            } else {
                logger.info('No matching web session found for this IP.');
            }
        }

        // 3. Create App Session
        await this.repository.createAppSession({
            userId,
            deviceId: device.id,
            videoId: matchedVideoId,
            isFirstInstall: data.isFirstInstall,
        });

        // Return the matched video ID so the app can auto-play
        // Hack: Serialize BigInt
        return {
            videoId: matchedVideoUuid,
            matched: !!matchedVideoId
        };
    }
}
