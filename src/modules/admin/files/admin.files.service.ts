import { prisma } from '../../../config/database.js';
import fs from 'fs';
import path from 'path';
import { env } from '../../../config/env.js';
import { AppError, NotFoundError } from '../../../core/errors/app-error.js';

export class AdminFilesService {
    async scanMediaStatus() {
        const videos = await prisma.video.findMany({
            select: {
                id: true,
                uuid: true,
                title: true,
                thumbnailUrl: true
            }
        });

        const missingThumbnails = [];
        const validThumbnails = [];

        for (const video of videos) {
            if (!video.thumbnailUrl) {
                missingThumbnails.push({ ...video, reason: 'No URL set' });
                continue;
            }

            // Check if it's a local file
            if (!video.thumbnailUrl.startsWith('http')) {
                // Remove potential leading slash or URL prefix if saved that way
                // Usually saved as 'uploads/thumbnails/...'
                const relativePath = video.thumbnailUrl;
                const absolutePath = path.resolve(process.cwd(), relativePath);

                if (!fs.existsSync(absolutePath)) {
                    missingThumbnails.push({ ...video, reason: 'File not found on disk' });
                } else {
                    validThumbnails.push(video);
                }
            } else {
                // External URL - assume valid or check via HEAD request (skip for now)
                validThumbnails.push(video);
            }
        }

        return {
            missingThumbnails,
            stats: {
                total: videos.length,
                missing: missingThumbnails.length,
                valid: validThumbnails.length
            }
        };
    }

    async reuploadThumbnail(videoId: string, file: Express.Multer.File) {
        // Check if video exists first
        const existingVideo = await prisma.video.findUnique({
            where: { uuid: videoId }
        });

        if (!existingVideo) {
            throw new NotFoundError('Video not found with given ID');
        }

        // file.path is the full path saved by multer (e.g. uploads/thumbnails/filename.jpg)
        // We need to store the relative path in the DB
        
        // Multer destination is usually absolute or relative to cwd. 
        // If we use the existing middleware, it likely saves to 'uploads/thumbnails'
        
        // Normalize path to be relative to CWD if necessary, but standard is to store what works with static serve
        // 'uploads/thumbnails/...' matches existing convention
        
        // On Windows, file.path might have backslashes. Convert to forward slashes for DB consistency
        const relativePath = file.path.replace(/\\/g, '/');

        const video = await prisma.video.update({
            where: { uuid: videoId },
            data: {
                thumbnailUrl: relativePath
            }
        });

        return {
            success: true,
            thumbnailUrl: video.thumbnailUrl
        };
    }
}
