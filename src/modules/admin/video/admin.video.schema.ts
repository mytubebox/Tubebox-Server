import { z } from 'zod';

export const createVideoSchema = z.object({
    body: z.object({
        title: z.string().min(3).max(255),
        description: z.string().optional(),
        thumbnailUrl: z.string().url().optional(),
        durationSeconds: z.number().int().positive().optional(),
        isSafe: z.boolean().default(true),
        sourceType: z.enum(['OWN', 'EXTERNAL', 'SOCIAL']).default('OWN'),
    }),
});

export const uploadVideoSchema = z.object({
    params: z.object({
        id: z.string().uuid(),
    }),
    body: z.object({
        contentType: z.string().regex(/^video\//, 'Must be a video mime type'),
    }),
});

export const processVideoSchema = z.object({
    params: z.object({
        id: z.string().uuid(),
    }),
    body: z.object({
        mode: z.enum(['MP4_ONLY', 'HLS']).default('MP4_ONLY'),
    }),
});

export const listVideosSchema = z.object({
    query: z.object({
        page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
        limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
        search: z.string().optional(),
        status: z.enum(['CREATED', 'PROCESSING', 'READY', 'BLOCKED']).optional(),
    }),
});
