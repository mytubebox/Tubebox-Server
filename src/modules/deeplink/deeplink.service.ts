import { DeepLinkRepository } from './deeplink.repository.js';
import { env } from '../../config/env.js';
import { AdminVideoRepository } from '../admin/video/admin.video.repository.js';
import { AppError } from '../../core/errors/app-error.js';
import { nanoid } from 'nanoid';
import logger from '../../config/logger.js';

export class DeepLinkService {
    constructor(
        private repository: DeepLinkRepository,
        private videoRepository: AdminVideoRepository // Reusing for findByUuid, ideally shared
    ) { }

    async generateLink(videoId: string) {
        const video = await this.videoRepository.findByUuid(videoId);
        if (!video) throw new AppError('Video not found', 404);

        // Check if a deep link already exists for this video
        let deepLink = await this.repository.findByVideoId(video.id);

        if (!deepLink) {
            const shortCode = nanoid(10); // 10 chars
            logger.info(`Generating new deep link for video: ${videoId}, shortCode: ${shortCode}`);
            deepLink = await this.repository.create(video.id, shortCode);
        } else {
            logger.info(`Reusing existing deep link for video: ${videoId}, shortCode: ${deepLink.shortCode}`);
        }

        return {
            shortCode: deepLink.shortCode,
            url: `${env.FRONTEND_URL}/s/${deepLink.shortCode}`
        };
    }

    async resolveDeepLink(shortCode: string, ip: string, ua: string, referrer?: string) {
        const deepLink = await this.repository.findByShortCode(shortCode);
        
        if (!deepLink) {
            logger.warn(`Deep link not found: ${shortCode}`);
            throw new AppError('Link not found', 404);
        }

        deepLink.video.thumbnailUrl=`${env.BASE_URL}/${deepLink.video.thumbnailUrl}`

        // Record Session (Fingerprint)
        logger.info(`Recording WebSession for deep link: ${shortCode}, ip: ${ip}, ua: ${ua}`);
        await this.repository.createWebSession(deepLink.id, ip, ua, referrer);

        // Return Video Info for Landing Page
        return {
            link: {
                deeplink: `${env.DEEPLINK_SCHEME}://videos/${deepLink.video.uuid}`,
            },
            content: {
                ...deepLink.video,
                type: 'video',
                id: deepLink.video.uuid,
                isSafe: true, // Placeholder logic
            },
            platforms: {
                android: {
                    packageName: env.ANDROID_PACKAGE_NAME,
                    storeUrl: `https://play.google.com/store/apps/details?id=${env.ANDROID_PACKAGE_NAME}`,
                },
                ios: {
                    bundleId: env.IOS_BUNDLE_ID,
                    storeUrl: `https://apps.apple.com/app/id${env.IOS_APP_STORE_ID}`,
                },
            },
        };
    }
}
