import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ForbiddenException } from '@nestjs/common';

import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Usuários')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Obter perfil do usuário logado' })
  @ApiResponse({ status: 200, description: 'Perfil obtido com sucesso' })
  async getProfile(@Request() req) {
    const user = await this.usersService.findById(req.user.id);
    return this.usersService.sanitizeUser(user);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Atualizar perfil do usuário' })
  @ApiResponse({ status: 200, description: 'Perfil atualizado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  async updateProfile(@Request() req, @Body() updateProfileDto: UpdateProfileDto) {
    const user = await this.usersService.updateProfile(req.user.id, updateProfileDto);
    return this.usersService.sanitizeUser(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter usuário por ID (admin)' })
  @ApiResponse({ status: 200, description: 'Usuário obtido com sucesso' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async findOne(@Request() req, @Param('id', ParseUUIDPipe) id: string) {
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('Acesso negado');
    }
    const user = await this.usersService.findById(id);
    return this.usersService.sanitizeUser(user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os usuários (admin)' })
  @ApiResponse({ status: 200, description: 'Lista de usuários obtida com sucesso' })
  async findAll(@Request() req) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('Acesso negado');
    }
    
    const users = await this.usersService.findAll();
    return users.map(user => this.usersService.sanitizeUser(user));
  }
}

