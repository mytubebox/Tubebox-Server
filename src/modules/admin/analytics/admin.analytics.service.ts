import { AdminAnalyticsRepository } from './admin.analytics.repository.js';
import { env } from '../../../config/env.js';

export class AdminAnalyticsService {
    constructor(private repository: AdminAnalyticsRepository) {}

    async getOverview() {
        // Parallel fetch
        const [dailyViews, platformStats, topVideosRaw] = await Promise.all([
            this.repository.getDailyViews(30), // Last 30 days
            this.repository.getPlatformDistribution(),
            this.repository.getTopVideos(5)
        ]);

        // Fill in missing dates for the last 30 days
        const chartData = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const found = dailyViews.find((v: { date: string; count: number }) => v.date === dateStr);
            chartData.push({
                date: dateStr,
                views: found ? found.count : 0
            });
        }

        const topVideos = topVideosRaw.map((v: any) => ({
            id: v.id.toString(),
            title: v.title,
            views: v._count.watchEvents,
            thumbnailUrl: v.thumbnailUrl && !v.thumbnailUrl.startsWith('http')
                ? `${env.BASE_URL}/${v.thumbnailUrl}`
                : v.thumbnailUrl
        }));

        return {
            viewsChart: chartData,
            platformDistribution: platformStats,
            topVideos
        };
    }
}
