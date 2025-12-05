import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) {}

  // Accepts object containing title, description, userId
  create(data: { title: string; description?: string; userId: number }) {
    const { userId, ...rest } = data;
    return this.prisma.todo.create({ data: { ...rest, userId } });
  }

  // Admin: find all
  findAll() {
    return this.prisma.todo.findMany({ orderBy: { createdAt: 'desc' } });
  }

  // For regular user: find by user
  findAllByUser(userId: number) {
    return this.prisma.todo.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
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
