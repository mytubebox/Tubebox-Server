import type { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service.js';
import { loginSchema, registerSchema, refreshTokenSchema, logoutSchema } from './auth.schema.js';
import { sendSuccess } from '../../core/utils/response.js';
import type { AuthRequest } from '../../core/middleware/auth.middleware.js';

export class AuthController {
  constructor(private authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = registerSchema.parse(req.body);
      const user = await this.authService.register(validatedData);
      return sendSuccess(res, user, 'User registered successfully', 201);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await this.authService.login(validatedData);
      return sendSuccess(res, result, 'Login successful');
    } catch (error) {
      next(error);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = refreshTokenSchema.parse(req.body);
      const result = await this.authService.refreshToken(refreshToken);
      return sendSuccess(res, result, 'Token refreshed successfully');
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = logoutSchema.parse(req.body);
      await this.authService.logout(refreshToken);
      return sendSuccess(res, { message: 'Logged out successfully' }, 'Logout successful');
    } catch (error) {
      next(error);
    }
  };

  me = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.id) {
         throw new Error('User not found in request');
      }
      const user = await this.authService.getProfile(req.user.id);
      return sendSuccess(res, user, 'User profile retrieved successfully');
    } catch (error) {
      next(error);
    }
  };
}
