import { AdminVideoRepository } from './admin.video.repository.js';
import { StorageService } from '../../../core/services/storage.service.js';
import { AppError } from '../../../core/errors/app-error.js';
import { VideoSourceType } from '@prisma/client';
import { env } from '../../../config/env.js';
import logger from '../../../config/logger.js';
import fs from 'fs';
import path from 'path';

export class AdminVideoService {
    constructor(
        private repository: AdminVideoRepository,
        private storageService: StorageService
    ) { }

    private mapVideoResponse(video: any) {
        if (video.thumbnailUrl && !video.thumbnailUrl.startsWith('http')) {
            video.thumbnailUrl = `${env.BASE_URL}/${video.thumbnailUrl}`;
        }
        return video;
    }

    async createVideo(data: {
        title: string;
        description?: string;
        sourceType: VideoSourceType;
        thumbnailUrl?: string;
        durationSeconds?: number;
        isSafe?: boolean;
    }, thumbnailFile?: Express.Multer.File) {
        logger.info(`Creating video metadata: ${data.title}`);
        const thumbnailPath = thumbnailFile
            ? thumbnailFile.path.replace(/\\/g, '/')
            : data.thumbnailUrl;
        const created = await this.repository.create({
            ...data,
            thumbnailUrl: thumbnailPath,
        });
        return this.mapVideoResponse(created);
    }

    async updateVideo(id: string, data: {
        title?: string;
        description?: string;
        isSafe?: boolean;
        durationSeconds?: number;
    }, thumbnailFile?: Express.Multer.File) {
        logger.info(`Updating video: ${id}`);
        const video = await this.repository.findByUuid(id);
        if (!video) throw new AppError('Video not found', 404);

        const updateData: any = { ...data };

        // Handle Thumbnail Replacement
        if (thumbnailFile) {
            // Delete old thumbnail if local
            if (video.thumbnailUrl && !video.thumbnailUrl.startsWith('http')) {
                const oldThumbPath = path.resolve(video.thumbnailUrl);
                if (fs.existsSync(oldThumbPath)) {
                    try {
                        fs.unlinkSync(oldThumbPath);
                    } catch (e) {
                        logger.error(`Failed to delete old thumbnail: ${e}`);
                    }
                }
            }
            updateData.thumbnailUrl = thumbnailFile.path.replace(/\\/g, '/');
        }

        const updated = await this.repository.update(id, updateData);
        return this.mapVideoResponse(updated);
    }

    async deleteVideo(id: string) {
        logger.info(`Deleting video: ${id}`);
        const video = await this.repository.findByIdWithStreams(id);
        if (!video) throw new AppError('Video not found', 404);

        // 1. Delete Thumbnail if local
        if (video.thumbnailUrl && !video.thumbnailUrl.startsWith('http')) {
            const thumbPath = path.resolve(video.thumbnailUrl);
            if (fs.existsSync(thumbPath)) {
                try {
                    fs.unlinkSync(thumbPath);
                    logger.info(`Deleted local thumbnail: ${thumbPath}`);
                } catch (e) {
                    logger.error(`Failed to delete thumbnail: ${e}`);
                }
            }
        }

        // 2. Delete Streams from S3
        if (video.streams && video.streams.length > 0) {
            for (const stream of video.streams) {
                try {
                    const baseUrl = `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/`;
                    if (stream.url.startsWith(baseUrl)) {
                        const key = stream.url.replace(baseUrl, '');
                        await this.storageService.deleteFile(key);
                        logger.info(`Deleted S3 file: ${key}`);
                    }
                } catch (e) {
                    logger.error(`Failed to delete stream file: ${e}`);
                }
            }
        }

        // 3. Delete from DB
        await this.repository.delete(id);
        logger.info(`Video deleted from DB: ${id}`);
    }

    async getUploadUrl(videoId: string, contentType: string) {
        const video = await this.repository.findByUuid(videoId);
        if (!video) throw new AppError('Video not found', 404);

        logger.info(`Generating upload URL for video: ${videoId}, contentType: ${contentType}`);
        const key = `${env.B2_FILE_NAME_PREFIX}videos/${video.uuid}/${Date.now()}_source`;
        const uploadUrl = await this.storageService.getUploadUrl(key, contentType);
        logger.error(uploadUrl);
        logger.error(key);
        return { uploadUrl, key };
    }

    async processVideo(videoId: string, key: string, mode: 'MP4_ONLY' | 'HLS') {
        // Need streams to cleanup old ones
        const video = await this.repository.findByIdWithStreams(videoId);
        if (!video) throw new AppError('Video not found', 404);

        logger.info(`Processing video: ${videoId}, mode: ${mode}`);

        // Cleanup old streams (Replacement Logic)
        if (video.streams && video.streams.length > 0) {
            logger.info(`Found existing streams for ${videoId}, cleaning up for replacement...`);
            for (const stream of video.streams) {
                try {
                    const baseUrl = `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/`;
                    if (stream.url.startsWith(baseUrl)) {
                        const key = stream.url.replace(baseUrl, '');
                        await this.storageService.deleteFile(key);
                        logger.info(`Deleted old S3 file: ${key}`);
                    }
                } catch (e) {
                    logger.error(`Failed to delete old stream file: ${e}`);
                }
            }
            await this.repository.deleteStreams(video.id);
        }

        // 1. Mark as Processing
        await this.repository.updateStatus(video.uuid, 'PROCESSING');

        // 2. Since we are doing "Deferred/Simple" flow:
        const publicUrl = this.storageService.getPublicUrl(key);

        // 3. Create Video Stream
        await this.repository.createStream(video.id, publicUrl, 'MP4');

        // 4. Update Video Status to READY
        const updatedVideo = await this.repository.update(video.uuid, {
            status: 'READY',
        });

        logger.info(`Video processed successfully: ${videoId}`);
        return updatedVideo;
    }

    async listVideos(params: {
        page: number;
        limit: number;
        search?: string;
        status?: any;
    }) {
        logger.info(`Listing videos: page=${params.page}, limit=${params.limit}, search=${params.search}`);
        const { total, videos } = await this.repository.findAll(params);

        const videosWithUrl = videos.map((video: any) => {
            if (video.deepLink) {
                video.deepLink.url = `${env.FRONTEND_URL}/s/${video.deepLink.shortCode}`;
            }
            if (video.thumbnailUrl && !video.thumbnailUrl.startsWith('http')) {
                video.thumbnailUrl = `${env.BASE_URL}/${video.thumbnailUrl}`;
            }
            return video;
        });

        return { total, videos: videosWithUrl };
    }
}
