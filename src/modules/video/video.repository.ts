import { PrismaClient, type Video, type VideoStream, Platform } from '@prisma/client';
import { prisma } from '../../config/database.js';

export class VideoRepository {
    async findByIdWithStream(uuid: string) {
        return prisma.video.findUnique({
            where: { uuid },
            include: {
                streams: {
                    where: { streamType: 'MP4' }, // Prefer MP4 for now as per requirements
                    take: 1
                },
                deepLink: true
            }
        });
    }

    async findByUuid(uuid: string): Promise<Video | null> {
        return prisma.video.findUnique({
            where: { uuid }
        });
    }

    async recordWatchEvent(data: {
        videoId: bigint;
        userId?: number | null;
        platform: Platform;
        watchedSeconds: number;
        completed?: boolean;
    }) {
        return prisma.videoWatchEvent.create({
            data: {
                videoId: data.videoId,
                userId: data.userId || null,
                platform: data.platform,
                watchedSeconds: data.watchedSeconds,
                completed: data.completed || false
            }
        });
    }
}
