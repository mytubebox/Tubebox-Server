import { prisma } from '../../../config/database.js';
import { Platform } from '@prisma/client';

export class AdminAnalyticsRepository {
    async getDailyViews(days: number) {
        const date = new Date();
        date.setDate(date.getDate() - days);

        const views = await prisma.videoWatchEvent.groupBy({
            by: ['createdAt'],
            where: {
                createdAt: {
                    gte: date
                }
            },
            _count: {
                id: true
            }
        });

        const grouped = views.reduce((acc: Record<string, number>, curr) => {
            const day = curr.createdAt.toISOString().split('T')[0] as string;
            acc[day] = (acc[day] || 0) + curr._count.id;
            return acc;
        }, {} as Record<string, number>);

        return Object.entries(grouped).map(([date, count]) => ({ date, count }));
    }

    async getPlatformDistribution() {
        const stats = await prisma.videoWatchEvent.groupBy({
            by: ['platform'],
            _count: {
                id: true
            }
        });

        return stats.map(s => ({
            platform: s.platform,
            count: s._count.id
        }));
    }

    async getTopVideos(limit: number) {
        return prisma.video.findMany({
            include: {
                _count: {
                    select: { watchEvents: true }
                }
            },
            orderBy: {
                watchEvents: {
                    _count: 'desc'
                }
            },
            take: limit
        });
    }
}
