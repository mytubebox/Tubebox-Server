import { prisma } from '../../config/database.js';
import { type DeepLink, type Video } from '@prisma/client';

export class DeepLinkRepository {
    async create(videoId: bigint, shortCode: string): Promise<DeepLink> {
        return prisma.deepLink.create({
            data: {
                videoId,
                shortCode,
            },
        });
    }

    async findByShortCode(shortCode: string): Promise<(DeepLink & { video: Video }) | null> {
        return prisma.deepLink.findUnique({
            where: { shortCode },
            include: { video: true },
        });
    }

    async findByVideoId(videoId: bigint): Promise<DeepLink | null> {
        return prisma.deepLink.findUnique({
            where: { videoId },
        });
    }

    async createWebSession(deepLinkId: bigint, ipAddress: string, userAgent: string, referrer?: string) {
        return prisma.webSession.create({
            data: {
                deepLinkId,
                ipAddress,
                userAgent,
                referrer,
            },
        });
    }
}
