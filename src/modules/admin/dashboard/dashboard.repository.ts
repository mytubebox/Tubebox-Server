import { prisma } from '../../../config/database.js';

export class DashboardRepository {
    async getStats() {
        const [totalVideos, totalViews, activeLinks, subscribers] = await Promise.all([
            prisma.video.count(),
            prisma.videoWatchEvent.count(),
            prisma.deepLink.count(),
            prisma.user.count({ where: { role: 'USER' } }),
        ]);

        return {
            totalVideos,
            totalViews,
            activeLinks,
            subscribers,
        };
    }

    async getStatsPriorTo(date: Date) {
        const [totalVideos, totalViews, activeLinks, subscribers] = await Promise.all([
            prisma.video.count({ where: { createdAt: { lt: date } } }),
            prisma.videoWatchEvent.count({ where: { createdAt: { lt: date } } }),
            prisma.deepLink.count({ where: { createdAt: { lt: date } } }),
            prisma.user.count({ where: { role: 'USER', createdAt: { lt: date } } }),
        ]);

        return {
            totalVideos,
            totalViews,
            activeLinks,
            subscribers,
        };
    }

    async checkDatabase() {
        try {
            await prisma.$queryRaw`SELECT 1`;
            return true;
        } catch {
            return false;
        }
    }

    async getRecentVideos(limit = 5) {
        return prisma.video.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                uuid: true,
                title: true,
                status: true,
                thumbnailUrl: true,
                createdAt: true,
                // Mock views for individual video for now if not aggregating
                // Or I can do a subquery count if Prisma supports it easily, or separate query.
                // For MVP dashboard, I'll just return video data and maybe mock "views" or fetch separately.
                // Let's count watchEvents for these videos?
                _count: {
                    select: { watchEvents: true }
                }
            }
        });
    }
}
