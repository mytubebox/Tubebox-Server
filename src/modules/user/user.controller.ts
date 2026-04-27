import type { Request, Response, NextFunction } from 'express';
import { UserService } from './user.service.js';
import { createUserSchema, updateUserSchema } from './user.schema.js';
import { sendSuccess } from '../../core/utils/response.js';
import type { AuthRequest } from '../../core/middleware/auth.middleware.js';

export class UserController {
  constructor(private userService: UserService) {}

  getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 10;
      const result = await this.userService.getAllUsers(page, limit);
      return sendSuccess(res, result.users, 'Users retrieved successfully', 200, result.meta);
    } catch (error) {
      next(error);
    }
  };

  getUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.getUser(req.params.id!);
      return sendSuccess(res, user, 'User retrieved successfully');
    } catch (error) {
      next(error);
    }
  };

  createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = createUserSchema.parse(JSON.parse(req.body.data || '{}'));
      const user = await this.userService.createUser(validatedData, req.file);
      return sendSuccess(res, user, 'User created successfully', 201);
    } catch (error) {
      next(error);
    }
  };

  updateUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = updateUserSchema.parse(req.body.data ? JSON.parse(req.body.data) : req.body);
      
      // req.user is guaranteed by auth middleware
      const requesterId = req.user!.id; 
      // Note: In auth middleware, we mapped id to user.uuid (check auth.service)? 
      // Let's verify auth.middleware.ts. 
      // Auth middleware decodes JWT. Auth service signs JWT with `user.uuid` as `id`.
      // So req.user.id IS the uuid.

      const requesterRole = req.user!.role;
      const targetUuid = req.params.id!;

      const user = await this.userService.updateUser(
        requesterId, 
        requesterRole, 
        targetUuid, 
        validatedData, 
        req.file
      );
      return sendSuccess(res, user, 'User updated successfully');
    } catch (error) {
      next(error);
    }
  };

  deleteUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const requesterId = req.user!.id;
      const requesterRole = req.user!.role;
      const targetUuid = req.params.id!;

      await this.userService.deleteUser(requesterId, requesterRole, targetUuid);
      return sendSuccess(res, { message: 'User deleted successfully' }, 'User deleted successfully');
    } catch (error) {
      next(error);
    }
  };
}
