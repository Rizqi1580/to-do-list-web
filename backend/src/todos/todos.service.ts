import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) {}

  create(data: CreateTodoDto & { userId: number }) {
    const { userId, ...rest } = data;
    return this.prisma.todo.create({ data: { ...rest, userId } });
  }

  // Admin: find all with pagination
  async findAll(opts?: { page?: number; limit?: number }) {
    const page = opts?.page && opts.page > 0 ? opts.page : 1;
    const limit = opts?.limit && opts.limit > 0 ? opts.limit : 10;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.todo.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.todo.count(),
    ]);

    return { data, meta: { total, page, limit } };
  }

  // For regular user: find by user with pagination
  async findAllByUser(userId: number, opts?: { page?: number; limit?: number }) {
    const page = opts?.page && opts.page > 0 ? opts.page : 1;
    const limit = opts?.limit && opts.limit > 0 ? opts.limit : 10;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.todo.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.todo.count({ where: { userId } }),
    ]);

    return { data, meta: { total, page, limit } };
  }

  async findOne(id: number) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });
    if (!todo) throw new NotFoundException('Todo not found');
    return todo;
  }

  async findOneForUser(id: number, user: any) {
    const todo = await this.findOne(id);
    if (user.role !== 'ADMIN' && todo.userId !== user.id) throw new ForbiddenException('Access denied');
    return todo;
  }

  async update(id: number, dto: UpdateTodoDto) {
    await this.findOne(id);
    return this.prisma.todo.update({ where: { id }, data: dto });
  }

  async updateForUser(id: number, dto: UpdateTodoDto, user: any) {
    const todo = await this.findOne(id);
    if (user.role !== 'ADMIN' && todo.userId !== user.id) throw new ForbiddenException('Access denied');
    return this.prisma.todo.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.todo.delete({ where: { id } });
  }

  async removeForUser(id: number, user: any) {
    const todo = await this.findOne(id);
    if (user.role !== 'ADMIN' && todo.userId !== user.id) throw new ForbiddenException('Access denied');
    return this.prisma.todo.delete({ where: { id } });
  }
}
