import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { StorageService } from '../storage/storage.service';

type Filters = {
  search?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  category?: string;
  status?: 'all' | 'active' | 'completed';
  dueBefore?: string;
  dueAfter?: string;
};

@Injectable()
export class TodosService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  private parseAttachments(raw: string | null): string[] {
    return raw ? JSON.parse(raw) : [];
  }

  // Lampiran disimpan sebagai JSON array berisi URL lengkap (Vercel Blob).
  private formatAttachments<T extends { attachments: string | null }>(todo: T) {
    return { ...todo, attachments: this.parseAttachments(todo.attachments) };
  }

  create(data: CreateTodoDto & { userId: number }) {
    const { userId, ...rest } = data;
    return this.prisma.todo.create({ data: { ...rest, userId } });
  }

  async findAll(opts?: { page?: number; limit?: number; filters?: Filters }) {
    const page = opts?.page && opts.page > 0 ? opts.page : 1;
    const limit = opts?.limit && opts.limit > 0 ? opts.limit : 10;
    const skip = (page - 1) * limit;
    const filters = opts?.filters;

    const where: any = {};

    if (filters) {
      const and: any[] = [];

      if (filters.search) {
        and.push({
          OR: [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
          ],
        });
      }

      if (filters.priority) {
        and.push({ priority: filters.priority });
      }

      if (filters.category) {
        and.push({ category: { equals: filters.category } });
      }

      if (filters.status && filters.status !== 'all') {
        and.push({ isDone: filters.status === 'completed' });
      }

      if (filters.dueBefore) {
        and.push({ dueDate: { lte: new Date(filters.dueBefore) } });
      }

      if (filters.dueAfter) {
        and.push({ dueDate: { gte: new Date(filters.dueAfter) } });
      }

      if (and.length) where.AND = and;
    }

    const [data, total] = await Promise.all([
      this.prisma.todo.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.todo.count({ where }),
    ]);

    const formattedData = data.map((todo) => this.formatAttachments(todo));

    return { data: formattedData, meta: { total, page, limit } };
  }

  async findAllByUser(userId: number, opts?: { page?: number; limit?: number; filters?: Filters }) {
    const page = opts?.page && opts.page > 0 ? opts.page : 1;
    const limit = opts?.limit && opts.limit > 0 ? opts.limit : 10;
    const skip = (page - 1) * limit;
    const filters = opts?.filters;

    const and: any[] = [{ userId }];

    if (filters) {
      if (filters.search) {
        and.push({
          OR: [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
          ],
        });
      }

      if (filters.priority) {
        and.push({ priority: filters.priority });
      }

      if (filters.category) {
        and.push({ category: { equals: filters.category } });
      }

      if (filters.status && filters.status !== 'all') {
        and.push({ isDone: filters.status === 'completed' });
      }

      if (filters.dueBefore) {
        and.push({ dueDate: { lte: new Date(filters.dueBefore) } });
      }

      if (filters.dueAfter) {
        and.push({ dueDate: { gte: new Date(filters.dueAfter) } });
      }
    }

    const where = { AND: and };

    const [data, total] = await Promise.all([
      this.prisma.todo.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.todo.count({ where }),
    ]);

    const formattedData = data.map((todo) => this.formatAttachments(todo));

    return { data: formattedData, meta: { total, page, limit } };
  }

  async findOne(id: number) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });
    if (!todo) throw new NotFoundException('Todo not found');
    return this.formatAttachments(todo);
  }

  async findOneForUser(id: number, user: any) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });
    if (!todo) throw new NotFoundException();
    if (todo.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException("You cannot view another user's todo");
    }
    return this.formatAttachments(todo);
  }

  async update(id: number, dto: UpdateTodoDto) {
    await this.findOne(id);
    return this.prisma.todo.update({ where: { id }, data: dto });
  }

  async updateForUser(id: number, dto: UpdateTodoDto, user: any) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });
    if (!todo) throw new NotFoundException();
    if (todo.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException("You cannot edit another user's todo");
    }
    return this.prisma.todo.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.todo.delete({ where: { id } });
  }

  async removeForUser(id: number, user: any) {
    const todo = await this.prisma.todo.findUnique({ where: { id } });
    if (!todo) throw new NotFoundException();
    if (todo.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException("You cannot delete another user's todo");
    }
    const deleted = await this.prisma.todo.delete({ where: { id } });
    for (const url of this.parseAttachments(todo.attachments)) {
      await this.storage.remove(url);
    }
    return deleted;
  }
}