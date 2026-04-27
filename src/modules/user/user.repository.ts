import { prisma } from '../../config/database.js';
import type { CreateUserInput, UpdateUserInput } from './user.schema.js';

export class UserRepository {
  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true, // Keep internal ID for service usage if needed, but exclude from final response in service
          uuid: true,
          email: true,
          firstName: true,
          lastName: true,
          profileUrl: true,
          role: true,
          status: true,
          lastLogin: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);
    return { users, total };
  }

  async findByUuid(uuid: string) {
    return prisma.user.findUnique({
      where: { uuid },
    });
  }

  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async create(data: CreateUserInput & { profileUrl?: string }) {
    return prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role as any,
        profileUrl: data.profileUrl,
      },
    });
  }

  async update(uuid: string, data: UpdateUserInput & { profileUrl?: string }) {
    return prisma.user.update({
      where: { uuid },
      data,
    });
  }

  async delete(uuid: string) {
    return prisma.user.delete({
      where: { uuid },
    });
  }
}
