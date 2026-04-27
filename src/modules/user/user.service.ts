import bcrypt from "bcrypt";
import { UserRepository } from "./user.repository.js";
import type { CreateUserInput, UpdateUserInput } from "./user.schema.js";
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from "../../core/errors/app-error.js";
import { env } from "../../config/env.js";

export class UserService {
  constructor(private userRepository: UserRepository) {}

  private mapUserResponse(user: any) {
    const { password, id, ...rest } = user;
    
    if (rest.profileUrl && !rest.profileUrl.startsWith('http')) {
      rest.profileUrl = `${env.BASE_URL}/${rest.profileUrl}`;
    }
    
    return rest;
  }

  async getAllUsers(page: number = 1, limit: number = 10) {
    const { users, total } = await this.userRepository.findAll(page, limit);

    // Transform to remove internal ID and map profileUrl
    const sanitizedUsers = users.map((user) => this.mapUserResponse(user));

    return {
      users: sanitizedUsers,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUser(uuid: string) {
    const user = await this.userRepository.findByUuid(uuid);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return this.mapUserResponse(user);
  }

  async createUser(data: CreateUserInput, profileFile?: Express.Multer.File) {
    const existingUser = await this.userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new ValidationError("User already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    let profileUrl = undefined;
    if (profileFile) {
      // Store relative path: uploads/profiles/filename.jpg
      profileUrl = profileFile.path.replace(/\\/g, "/");
    }

    const user = await this.userRepository.create({
      ...data,
      password: hashedPassword,
      profileUrl,
    });

    return this.mapUserResponse(user);
  }

  async updateUser(
    requesterId: string,
    requesterRole: string,
    targetUuid: string,
    data: UpdateUserInput,
    profileFile?: Express.Multer.File
  ) {
    const user = await this.userRepository.findByUuid(targetUuid);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    // Authorization Check
    if (requesterRole !== "ADMIN" && user.uuid !== requesterId) {
      throw new ForbiddenError("You can only update your own profile");
    }

    // Prevent non-admins from changing roles or status
    if (requesterRole !== "ADMIN") {
      if (data.role || data.status) {
        throw new ForbiddenError(
          "You are not authorized to change role or status"
        );
      }
    }

    // Prevent self-deactivation or self-role change (even for Admin)
    if (user.uuid === requesterId) {
        if (data.status && data.status !== user.status) {
            throw new ForbiddenError("You cannot change your own status to avoid locking yourself out");
        }
        if (data.role && data.role !== user.role) {
            throw new ForbiddenError("You cannot change your own role");
        }
    }

    let updates: any = { ...data };
    delete updates.currentPassword;
    delete updates.newPassword;
    delete updates.confirmPassword;

    // Handle Password Change
    if (data.newPassword) {
      const isPasswordValid = await bcrypt.compare(
        data.currentPassword!,
        user.password
      );
      if (!isPasswordValid) {
        throw new ValidationError("Invalid current password");
      }
      updates.password = await bcrypt.hash(data.newPassword, 12);
    }

    if (profileFile) {
      // Store relative path
      updates.profileUrl = profileFile.path.replace(/\\/g, "/");
    }

    const updatedUser = await this.userRepository.update(targetUuid, updates);
    return this.mapUserResponse(updatedUser);
  }

  async deleteUser(
    requesterId: string,
    requesterRole: string,
    targetUuid: string
  ) {
    const user = await this.userRepository.findByUuid(targetUuid);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (user.uuid === requesterId) {
        throw new ForbiddenError("You cannot delete your own account");
    }

    if (requesterRole !== "ADMIN" && user.uuid !== requesterId) {
      throw new ForbiddenError("You can only delete your own profile");
    }

    await this.userRepository.delete(targetUuid);
  }
}
