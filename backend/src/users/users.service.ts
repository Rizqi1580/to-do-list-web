import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(
    email: string,
    password: string,
    role: 'USER' | 'ADMIN' = 'USER',
  ): Promise<User> {
    return this.prisma.user.create({
      data: { email, password, role },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    return {
      ...user,
      avatarUrl: user?.avatar
        ? `http://localhost:3001/uploads/${user.avatar}`
        : null,
    };
  }

  async findAll() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Format avatarUrl untuk semua users
    return users.map((user) => ({
      ...user,
      avatarUrl: user.avatar
        ? `http://localhost:3001/uploads/${user.avatar}`
        : null,
    }));
  }

  async findTodosByUserId(userId: number) {
    return this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async updateName(id: number, name: string) {
    return this.prisma.user.update({
      where: { id },
      data: { name },
    });
  }

  async changePassword(id: number, oldPass: string, newPass: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new BadRequestException('User not found');

    const match = await bcrypt.compare(oldPass, user.password);
    if (!match) throw new BadRequestException('Old password wrong');

    const hashed = await bcrypt.hash(newPass, 10);

    return this.prisma.user.update({
      where: { id },
      data: { password: hashed },
    });
  }

  async updateAvatar(id: number, filename: string) {
    return this.prisma.user.update({
      where: { id },
      data: { avatar: filename },
    });
  }
}
