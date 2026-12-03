import {
  Controller,
  Get,
  Param,
  Req,
  UseGuards,
  Patch,
  Body,
  UseInterceptors,
  Post,
  UploadedFile,
  BadRequestException,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';
import { User } from '../auth/user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from '../storage/storage.service';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  findAllUsers() {
    return this.usersService.findAll();
  }

  @Get(':id/todos')
  getUserTodos(@Param('id') id: number) {
    return this.usersService.findTodosByUserId(Number(id));
  }

  @Get('me')
  async getProfile(@Req() req) {
    return this.usersService.findById(req.user.id); 
  }

  @Patch('me')
  async updateName(@Req() req, @Body() body: { name: string }) {
    return this.usersService.updateName(req.user.id, body.name); 
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Req() req,
    @Body() body: { oldPassword: string; newPassword: string },
  ) {
    return this.usersService.changePassword(
      req.user.id, 
      body.oldPassword,
      body.newPassword,
    );
  }

  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('avatar'))
  async uploadAvatar(@UploadedFile() file: Express.Multer.File, @Req() req) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const previous = await this.usersService.findById(req.user.id);
    const ext = file.originalname.split('.').pop() || 'jpg';
    const url = await this.storage.upload('avatars', `avatar_${req.user.id}.${ext}`, file);

    await this.usersService.updateAvatar(req.user.id, url);
    await this.storage.remove(previous?.avatar);
    return this.usersService.findById(req.user.id);
  }

  @Get('search')
  async searchUsers(@Query('q') query: string, @Req() req) {
    return this.usersService.searchByName(query);
  }
}
