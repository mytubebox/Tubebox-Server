import { prisma } from '../../config/database.js';
import { type WebSession, type AppSession, type Device } from '@prisma/client';

export class AnalyticsRepository {
    async findRecentWebSessions(ipAddress: string, _userAgent?: string, windowSeconds = 1800) {
        const since = new Date(Date.now() - windowSeconds * 1000);
        return prisma.webSession.findMany({
            where: {
                ipAddress,
                createdAt: { gte: since },
            },
            orderBy: { createdAt: 'desc' },
            include: {
                deepLink: {
                    include: {
                        video: true
                    }
                }
            },
        });
    }

    async createDevice(data: { platform: 'ANDROID' | 'IOS'; fingerprint?: string; appVersion?: string; userId?: number }) {
        return prisma.device.create({
            data: {
                platform: data.platform,
                deviceFingerprint: data.fingerprint,
                appVersion: data.appVersion,
                userId: data.userId,
            },
        });
    }

    async createAppSession(data: { userId?: number; deviceId?: bigint; videoId?: bigint; isFirstInstall: boolean }) {
        return prisma.appSession.create({
            data: {
                userId: data.userId,
                deviceId: data.deviceId,
                videoId: data.videoId,
                isFirstInstall: data.isFirstInstall,
            },
        });
    }
}
