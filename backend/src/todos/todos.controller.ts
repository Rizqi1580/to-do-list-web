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

@UseGuards(JwtAuthGuard)
@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('files', 5))
  async create(
    @Body() createTodoDto: CreateTodoDto,
    @User() user: any,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const fs = require('fs');
    const path = 'uploads/todos';

    if (!fs.existsSync(path)) {
      fs.mkdirSync(path, { recursive: true });
    }

    const uploadedFiles: string[] = [];
    if (files && files.length > 0) {
      for (const file of files) {
        const filename = `todo_${user.id}_${Date.now()}_${file.originalname}`;
        const filepath = `${path}/${filename}`;
        fs.writeFileSync(filepath, file.buffer);
        uploadedFiles.push(filename);
      }
    }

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
    const fs = require('fs');
    const path = 'uploads/todos';

    const uploadedFiles: string[] = [];
    if (files && files.length > 0) {
      if (!fs.existsSync(path)) {
        fs.mkdirSync(path, { recursive: true });
      }

      for (const file of files) {
        const filename = `todo_${user.id}_${Date.now()}_${file.originalname}`;
        const filepath = `${path}/${filename}`;
        fs.writeFileSync(filepath, file.buffer);
        uploadedFiles.push(filename);
      }
    }

    const data: UpdateTodoDto = { ...updateTodoDto };

    if (uploadedFiles.length > 0) {
      const todo = await this.todosService.findOneForUser(id, user);
      const existing = todo.attachments ? JSON.parse(todo.attachments as any) : [];
      data.attachments = JSON.stringify([...existing, ...uploadedFiles]);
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
    const fs = require('fs');
    const todo = await this.todosService.findOneForUser(id, user);

    if (!todo.attachments) {
      throw new BadRequestException('No attachments found');
    }

    const attachments = JSON.parse(todo.attachments as any);
    const newAttachments = attachments.filter((f: string) => f !== filename);

    const filepath = `uploads/todos/${filename}`;
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }

    const updateData: UpdateTodoDto = {
      attachments: newAttachments.length > 0 ? JSON.stringify(newAttachments) : null,
    };

    return this.todosService.updateForUser(id, updateData, user);
  }
}