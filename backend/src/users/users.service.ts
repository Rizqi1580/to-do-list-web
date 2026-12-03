import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // Jangan pernah kirim hash password ke client. Kolom avatar sudah berisi URL lengkap.
  private toPublic<T extends { password?: string; avatar: string | null }>(user: T) {
    const { password, ...rest } = user;
    return { ...rest, avatarUrl: user.avatar ?? null };
  }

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
    // Dipakai juga oleh JwtStrategy: null => token ditolak (401).
    return user ? this.toPublic(user) : null;
  }

  async findAll() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return users.map((user) => this.toPublic(user));
  }

  async findTodosByUserId(userId: number) {
    const todos = await this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    return todos.map((todo) => ({
      ...todo,
      attachments: todo.attachments ? (JSON.parse(todo.attachments) as string[]) : [],
    }));
  }

  async updateName(id: number, name: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { name },
    });
    return this.toPublic(user);
  }

  async changePassword(id: number, oldPass: string, newPass: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new BadRequestException('User not found');

    const match = await bcrypt.compare(oldPass, user.password);
    if (!match) throw new BadRequestException('Old password wrong');

    const hashed = await bcrypt.hash(newPass, 10);

    const updated = await this.prisma.user.update({
      where: { id },
      data: { password: hashed },
    });
    return this.toPublic(updated);
  }

  async updateAvatar(id: number, avatarUrl: string) {
    return this.prisma.user.update({
      where: { id },
      data: { avatar: avatarUrl },
    });
  }

  async searchByName(query: string) {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const users = await this.prisma.user.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        name: true,
        avatar: true,
        createdAt: true,
      },
      orderBy: { name: 'asc' },
      take: 20, // limit ke 20 hasil
    });

    return users.map((user) => this.toPublic(user));
  }
}
