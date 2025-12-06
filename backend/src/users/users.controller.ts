import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';
import { User } from '../auth/user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAllUsers(@User() user: any) {
    return this.usersService.findAll();
  }

  @Get(':id/todos')
  getUserTodos(@Param('id') id: number) {
    return this.usersService.findTodosByUserId(Number(id));
  }
}