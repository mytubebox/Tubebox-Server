import { VideoRepository } from './video.repository.js';
import { StorageService } from '../../core/services/storage.service.js';
import { AppError } from '../../core/errors/app-error.js';
import logger from '../../config/logger.js';
import { env } from '../../config/env.js';
import { Platform } from '@prisma/client';

export class VideoService {
    constructor(
        private repository: VideoRepository,
        private storageService: StorageService
    ) { }

    async getVideoDetails(videoId: string) {
        logger.info(`Fetching details for video: ${videoId}`);
        const video = await this.repository.findByIdWithStream(videoId);
        if (!video) throw new AppError('Video not found', 404);

        if (video.status !== 'READY') {
            logger.warn(`Attempt to play unready video: ${videoId}, status: ${video.status}`);
            throw new AppError('Video is not ready for playback', 400);
        }

        const stream = video.streams[0];
        if (!stream) {
            logger.error(`No stream found for ready video: ${videoId}`);
            throw new AppError('No playable stream found', 404);
        }

        // Generate Presigned URL
        // Extract key from stored URL: https://s3.../bucket/key
        // Standard pattern: baseUrl/bucket/key
        let playbackUrl = stream.url;
        const bucketPrefix = `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/`;
        
        if (stream.url.startsWith(bucketPrefix)) {
            const key = stream.url.replace(bucketPrefix, '');
            try {
                playbackUrl = await this.storageService.getDownloadUrl(key);
                logger.info(`Generated presigned URL for key: ${key}`);
            } catch (err) {
                logger.error(`Failed to generate presigned URL: ${err}`);
                // Fallback to original URL (might fail on client, but better than crash)
            }
        }

        const thumbnailUrl = video.thumbnailUrl 
            ? (video.thumbnailUrl.startsWith('http') 
                ? video.thumbnailUrl 
                : `${env.BASE_URL}/${video.thumbnailUrl.replace(/^\/+/, '')}`)
            : null;

        return {
            playbackUrl: playbackUrl,
            resumeFrom: 0, // Placeholder for future "Resume" feature
            title: video.title,
            description: video.description,
            thumbnailUrl: thumbnailUrl,
            shortCode: video.deepLink?.shortCode
        };
    }

    async recordWatchEvent(
        videoId: string, 
        userId: number | null, 
        platform: Platform, 
        watchedSeconds: number,
        completed: boolean = false
    ) {
        const video = await this.repository.findByUuid(videoId);
        if (!video) {
            throw new AppError('Video not found', 404);
        }

        await this.repository.recordWatchEvent({
            videoId: video.id,
            userId,
            platform,
            watchedSeconds,
            completed
        });

        return { success: true };
    }
}
