import { z } from 'zod';

export const updateUserSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  currentPassword: z.string().optional().or(z.literal('')).transform(v => v === "" ? undefined : v),
  newPassword: z.string().min(8).optional().or(z.literal('')).transform(v => v === "" ? undefined : v),
  confirmPassword: z.string().optional().or(z.literal('')).transform(v => v === "" ? undefined : v),
}).refine((data) => {
  if (data.newPassword && !data.currentPassword) {
    return false;
  }
  return true;
}, {
  message: "Current password is required to set a new password",
  path: ["currentPassword"]
}).refine((data) => {
  if (data.currentPassword && !data.newPassword) {
    return false;
  }
  return true;
}, {
  message: "New password is required if current password is provided",
  path: ["newPassword"]
}).refine((data) => {
  if (data.newPassword !== data.confirmPassword) {
    return false;
  }
  return true;
}, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  role: z.enum(['USER', 'ADMIN']).default('USER'),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
