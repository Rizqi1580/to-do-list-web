import { Controller, Get, Post, Body, Param, Put, Delete, ParseIntPipe, UseGuards, Query } from '@nestjs/common';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../auth/user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  create(@Body() createTodoDto: CreateTodoDto, @User() user: any) {
    // create belongs to logged-in user
    return this.todosService.create({ ...createTodoDto, userId: user.id });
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
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTodoDto: UpdateTodoDto,
    @User() user: any,
  ) {
    return this.todosService.updateForUser(id, updateTodoDto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @User() user: any) {
    return this.todosService.removeForUser(id, user);
  }
}
