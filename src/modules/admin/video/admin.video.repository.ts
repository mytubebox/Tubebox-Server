import { PrismaClient, type Video, VideoStatus, type VideoSourceType } from '@prisma/client';
import { prisma } from '../../../config/database.js';

export class AdminVideoRepository {
    async create(data: {
        title: string;
        description?: string;
        sourceType: VideoSourceType;
        thumbnailUrl?: string;
        durationSeconds?: number;
        isSafe?: boolean;
    }): Promise<Video> {
        // Note: Database uses BigInt for ID, but we often iterate via UUID which is more API friendly
        // However, Prisma Client returns BigInts which fail JSON serialization unless handled.
        // We should treat BigInts carefully.
        return prisma.video.create({
            data: {
                title: data.title,
                description: data.description,
                sourceType: data.sourceType,
                status: 'CREATED',
                thumbnailUrl: data.thumbnailUrl,
                durationSeconds: data.durationSeconds,
                isSafe: data.isSafe ?? true,
            },
        });
    }

    async findByUuid(uuid: string): Promise<Video | null> {
        return prisma.video.findUnique({
            where: { uuid },
        });
    }

    async updateStatus(uuid: string, status: VideoStatus): Promise<Video> {
        return prisma.video.update({
            where: { uuid },
            data: { status },
        });
    }

    async update(uuid: string, data: Partial<Video>): Promise<Video> {
        return prisma.video.update({
            where: { uuid },
            data,
        });
    }

    async delete(uuid: string): Promise<Video> {
        return prisma.video.delete({
            where: { uuid },
        });
    }

    async findByIdWithStreams(uuid: string) {
        return prisma.video.findUnique({
            where: { uuid },
            include: {
                streams: true,
            }
        });
    }

    async deleteStreams(videoId: bigint) {
        return prisma.videoStream.deleteMany({
            where: { videoId },
        });
    }

    async createStream(videoId: bigint, url: string, type: 'MP4' | 'HLS' = 'MP4') {
        return prisma.videoStream.create({
            data: {
                videoId,
                streamType: type,
                url,
                quality: 'AUTO',
            },
        });
    }

    async findAll(params: {
        page: number;
        limit: number;
        search?: string;
        status?: VideoStatus;
    }) {
        const { page, limit, search, status } = params;
        const skip = (page - 1) * limit;

        const where: any = {};
        if (status) {
            where.status = status;
        }
        if (search) {
            where.OR = [
                { title: { contains: search } },
                { description: { contains: search } },
            ];
        }

        const [total, videos] = await Promise.all([
            prisma.video.count({ where }),
            prisma.video.findMany({
                where,
                include: {
                    streams: true,
                    deepLink: true,
                },
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
        ]);

        return { total, videos };
    }
}
