import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import ms from 'ms';
import { randomUUID } from 'crypto';
import { env } from '../../config/env.js';
import { AuthError, ValidationError } from '../../core/errors/app-error.js';
import { AuthRepository } from './auth.repository.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';
import logger from '../../config/logger.js';
import { prisma } from '../../config/database.js';

export class AuthService {
  constructor(private authRepository: AuthRepository) {}

  private mapUserResponse(user: any) {
    const { password, id, ...rest } = user;
    if (rest.profileUrl && !rest.profileUrl.startsWith('http')) {
      rest.profileUrl = `${env.BASE_URL}/${rest.profileUrl}`;
    }
    return rest;
  }

  private getRefreshTokenExpiresAt() {
    const duration = ms(env.JWT_REFRESH_EXPIRES_IN as any);
    return new Date(Date.now() + duration);
  }

  async register(data: RegisterInput) {
    const existingUser = await this.authRepository.findByEmail(data.email);
    if (existingUser) {
      logger.warn(`Registration attempt for existing email: ${data.email}`);
      throw new ValidationError('User already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);
    
    // Using transaction for user creation
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          password: hashedPassword,
          role: 'USER', // Always default to USER for registration
        },
      });
      return newUser;
    });

    logger.info(`User registered: ${user.id}`);
    return this.mapUserResponse(user);
  }

  async login(data: LoginInput) {
    const user = await this.authRepository.findByEmail(data.email);
    if (!user || user.status !== 'ACTIVE') {
      logger.warn(`Failed login attempt for email: ${data.email}`);
      throw new AuthError('Invalid credentials or account inactive');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.password);
    if (!isPasswordValid) {
      logger.warn(`Invalid password for user: ${user.id}`);
      throw new AuthError('Invalid credentials');
    }

    const accessToken = this.generateAccessToken(user.uuid, user.role);
    const refreshToken = this.generateRefreshToken(user.uuid);

    // Save refresh token to DB and update last login
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      });

      const expiresAt = this.getRefreshTokenExpiresAt();

      await tx.refreshToken.create({
        data: {
          userId: user.id,
          token: refreshToken,
          expiresAt,
        },
      });
    });

    logger.info(`User logged in: ${user.uuid}`);
    const userWithoutPassword = this.mapUserResponse(user);
    return {
      user: userWithoutPassword,
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  async refreshToken(token: string) {
    const storedToken = await this.authRepository.findRefreshToken(token);
    if (!storedToken || storedToken.revoked || storedToken.expiresAt < new Date()) {
      logger.warn(`Invalid refresh token attempt: ${token}`);
      throw new AuthError('Invalid or expired refresh token');
    }

    // Optional: Revoke old token and issue new one (Rotation)
    const accessToken = this.generateAccessToken(storedToken.user.uuid, storedToken.user.role);
    const newRefreshToken = this.generateRefreshToken(storedToken.user.uuid);

    await prisma.$transaction(async (tx) => {
      // Re-fetch to ensure it wasn't revoked in a race condition
      const currentToken = await tx.refreshToken.findUnique({
        where: { id: storedToken.id },
      });

      if (!currentToken || currentToken.revoked) {
        throw new AuthError('Token has already been used or revoked');
      }

      await tx.refreshToken.update({
        where: { id: storedToken.id },
        data: { revoked: true, replacedBy: newRefreshToken },
      });

      const expiresAt = this.getRefreshTokenExpiresAt();

      await tx.refreshToken.create({
        data: {
          userId: storedToken.user.id,
          token: newRefreshToken,
          expiresAt,
        },
      });
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshToken: string) {
    const storedToken = await this.authRepository.findRefreshToken(refreshToken);
    if (storedToken) {
      await this.authRepository.revokeRefreshToken(refreshToken);
      logger.info(`User logged out, token revoked: ${storedToken.userId}`);
    }
  }

  async logoutAll(uuid: string) {
    const user = await this.authRepository.findById(uuid);
    if (user) {
       await this.authRepository.revokeAllUserTokens(user.id);
       logger.info(`User logged out from all devices: ${uuid}`);
    }
  }

  private generateAccessToken(userId: string, role: string) {
    return jwt.sign(
      { id: userId, role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );
  }

  private generateRefreshToken(userId: string) {
    return jwt.sign(
      { id: userId, jti: randomUUID() },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any }
    );
  }

  async getProfile(userId: string) {
    const user = await this.authRepository.findById(userId);
    if (!user) {
      throw new AuthError('User not found');
    }
    return this.mapUserResponse(user);
  }
}
