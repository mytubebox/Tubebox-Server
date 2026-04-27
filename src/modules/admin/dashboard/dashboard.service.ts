import { DashboardRepository } from './dashboard.repository.js';
import { env } from '../../../config/env.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

export class DashboardService {
    constructor(private repository: DashboardRepository) {}

    private getDirSize(dirPath: string): number {
        let size = 0;
        if (!fs.existsSync(dirPath)) return 0;
        
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            const stats = fs.statSync(filePath);
            if (stats.isDirectory()) {
                size += this.getDirSize(filePath);
            } else {
                size += stats.size;
            }
        }
        return size;
    }

    private formatBytes(bytes: number): string {
        return (bytes / (1024 * 1024 * 1024)).toFixed(2); // GB
    }

    private calculatePercentageChange(current: number, previous: number): string {
        if (previous === 0) {
            return current > 0 ? '+100%' : '0%';
        }
        const change = ((current - previous) / previous) * 100;
        const sign = change > 0 ? '+' : '';
        return `${sign}${change.toFixed(1)}%`;
    }

    async getDashboardData() {
        const stats = await this.repository.getStats();
        
        const date30DaysAgo = new Date();
        date30DaysAgo.setDate(date30DaysAgo.getDate() - 30);
        const previousStats = await this.repository.getStatsPriorTo(date30DaysAgo);

        const recentVideosRaw = await this.repository.getRecentVideos();
        const isDbUp = await this.repository.checkDatabase();

        // Storage Usage
        const uploadsSize = this.getDirSize(path.join(process.cwd(), 'uploads'));
        const totalQuota = 20 * 1024 * 1024 * 1024; // 20 GB mock quota
        const storageUsagePercent = Math.min(Math.round((uploadsSize / totalQuota) * 100), 100);

        // System Metrics
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const memUsagePercent = Math.round((usedMem / totalMem) * 100);
        
        const loadAvg = os.loadavg(); // [1, 5, 15] min
        const uptime = os.uptime(); // seconds

        const recentVideos = recentVideosRaw.map(video => ({
            id: video.id.toString(), // BigInt to string
            uuid: video.uuid,
            title: video.title,
            status: video.status,
            date: video.createdAt.toISOString(), // ISO string for frontend to handle
            views: video._count.watchEvents.toString(),
            thumbnailUrl: video.thumbnailUrl && !video.thumbnailUrl.startsWith('http') 
                ? `${env.BASE_URL}/${video.thumbnailUrl}` 
                : video.thumbnailUrl
        }));

        return {
            stats: [
                { 
                    title: 'Total Videos', 
                    value: stats.totalVideos.toString(), 
                    change: this.calculatePercentageChange(stats.totalVideos, previousStats.totalVideos), 
                    icon: 'Video', 
                    description: 'Total uploaded' 
                },
                { 
                    title: 'Total Views', 
                    value: stats.totalViews.toString(), 
                    change: this.calculatePercentageChange(stats.totalViews, previousStats.totalViews), 
                    icon: 'PlayCircle', 
                    description: 'All time views' 
                },
                { 
                    title: 'Active Links', 
                    value: stats.activeLinks.toString(), 
                    change: this.calculatePercentageChange(stats.activeLinks, previousStats.activeLinks), 
                    icon: 'Share2', 
                    description: 'Generated deep links' 
                },
                { 
                    title: 'Total Users', 
                    value: stats.subscribers.toString(), 
                    change: this.calculatePercentageChange(stats.subscribers, previousStats.subscribers), 
                    icon: 'Users', 
                    description: 'Registered users' 
                },
            ],
            recentVideos,
            health: {
                server: 'online',
                database: isDbUp ? 'online' : 'offline',
                storage: {
                    used: this.formatBytes(uploadsSize),
                    total: 20, // GB
                    percent: storageUsagePercent
                },
                memory: {
                    used: this.formatBytes(usedMem),
                    total: this.formatBytes(totalMem),
                    percent: memUsagePercent
                },
                system: {
                    uptime: uptime,
                    loadAvg: loadAvg,
                    platform: os.platform(),
                    arch: os.arch()
                }
            }
        };
    }
}
