import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  ParseIntPipe,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../auth/user.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { StorageService } from '../storage/storage.service';

@UseGuards(JwtAuthGuard)
@Controller('todos')
export class TodosController {
  constructor(
    private readonly todosService: TodosService,
    private readonly storage: StorageService,
  ) {}

  private async uploadAttachments(userId: number, files?: Express.Multer.File[]) {
    const urls: string[] = [];
    for (const file of files ?? []) {
      const filename = `todo_${userId}_${Date.now()}_${file.originalname}`;
      urls.push(await this.storage.upload('todos', filename, file));
    }
    return urls;
  }

  @Post()
  @UseInterceptors(FilesInterceptor('files', 5))
  async create(
    @Body() createTodoDto: CreateTodoDto,
    @User() user: any,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const uploadedFiles = await this.uploadAttachments(user.id, files);

    const data: CreateTodoDto & { userId: number } = {
      ...createTodoDto,
      userId: user.id,
      attachments: uploadedFiles.length > 0 ? JSON.stringify(uploadedFiles) : null,
    };

    return this.todosService.create(data);
  }

  @Get()
  async findAll(
    @User() user: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('priority') priority?: 'LOW' | 'MEDIUM' | 'HIGH',
    @Query('category') category?: string,
    @Query('status') status?: 'all' | 'active' | 'completed',
    @Query('dueBefore') dueBefore?: string,
    @Query('dueAfter') dueAfter?: string,
  ) {
    const p = page ? parseInt(page, 10) : 1;
    const l = limit ? parseInt(limit, 10) : 10;
    const filters = { search, priority, category, status, dueBefore, dueAfter };

    if (user.role === 'ADMIN') return this.todosService.findAll({ page: p, limit: l, filters });
    return this.todosService.findAllByUser(user.id, { page: p, limit: l, filters });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @User() user: any) {
    return this.todosService.findOneForUser(id, user);
  }

  @Put(':id')
  @UseInterceptors(FilesInterceptor('files', 5))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTodoDto: UpdateTodoDto,
    @User() user: any,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const uploadedFiles = await this.uploadAttachments(user.id, files);

    const data: UpdateTodoDto = { ...updateTodoDto };

    if (uploadedFiles.length > 0) {
      const todo = await this.todosService.findOneForUser(id, user);
      data.attachments = JSON.stringify([...todo.attachments, ...uploadedFiles]);
    }

    return this.todosService.updateForUser(id, data, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @User() user: any) {
    return this.todosService.removeForUser(id, user);
  }

  @Delete(':id/attachment/:filename')
  async deleteAttachment(
    @Param('id', ParseIntPipe) id: number,
    @Param('filename') filename: string,
    @User() user: any,
  ) {
    const todo = await this.todosService.findOneForUser(id, user);
    const attachments: string[] = todo.attachments;

    // Frontend mengirim bagian terakhir dari URL file sebagai "filename".
    const target = attachments.find((url) => url.split('/').pop() === filename);
    if (!target) {
      throw new BadRequestException('Attachment not found');
    }

    const newAttachments = attachments.filter((url) => url !== target);

    const updateData: UpdateTodoDto = {
      attachments: newAttachments.length > 0 ? JSON.stringify(newAttachments) : null,
    };

    const result = await this.todosService.updateForUser(id, updateData, user);
    await this.storage.remove(target);
    return result;
  }
}