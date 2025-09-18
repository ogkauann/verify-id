import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
  ParseIntPipe,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { AdminService } from './admin.service';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { ReviewDocumentDto } from './dto/review-document.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { UserStatus } from '../users/entities/user.entity';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Obter estatísticas do dashboard' })
  @ApiResponse({ status: 200, description: 'Estatísticas obtidas com sucesso' })
  async getDashboardStats(@Request() req) {
    return this.adminService.getDashboardStats();
  }

  @Get('pending-verifications')
  @ApiOperation({ summary: 'Obter verificações pendentes' })
  @ApiResponse({ status: 200, description: 'Verificações obtidas com sucesso' })
  async getPendingVerifications(
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
  ) {
    return this.adminService.getPendingVerifications(limit);
  }

  @Get('pending-documents')
  @ApiOperation({ summary: 'Obter documentos pendentes' })
  @ApiResponse({ status: 200, description: 'Documentos obtidos com sucesso' })
  async getPendingDocuments(
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
  ) {
    return this.adminService.getPendingDocuments(limit);
  }

  @Post('verifications/:id/review')
  @ApiOperation({ summary: 'Revisar verificação' })
  @ApiResponse({ status: 200, description: 'Verificação revisada com sucesso' })
  @ApiResponse({ status: 404, description: 'Verificação não encontrada' })
  async reviewVerification(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() reviewDto: ReviewVerificationDto,
    @Request() req,
  ) {
    return this.adminService.reviewVerification(id, reviewDto, req.user.id);
  }

  @Post('documents/:id/review')
  @ApiOperation({ summary: 'Revisar documento' })
  @ApiResponse({ status: 200, description: 'Documento revisado com sucesso' })
  @ApiResponse({ status: 404, description: 'Documento não encontrado' })
  async reviewDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() reviewDto: ReviewDocumentDto,
    @Request() req,
  ) {
    return this.adminService.reviewDocument(id, reviewDto, req.user.id);
  }

  @Get('users')
  @ApiOperation({ summary: 'Listar usuários' })
  @ApiResponse({ status: 200, description: 'Usuários listados com sucesso' })
  async getUsers(
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
    @Query('status') status?: UserStatus,
  ) {
    return this.adminService.getUsers(page, limit, status);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Obter detalhes do usuário' })
  @ApiResponse({ status: 200, description: 'Detalhes obtidos com sucesso' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async getUserDetails(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserDetails(id);
  }

  @Put('users/:id/status')
  @ApiOperation({ summary: 'Atualizar status do usuário' })
  @ApiResponse({ status: 200, description: 'Status atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateStatusDto: UpdateUserStatusDto,
    @Request() req,
  ) {
    return this.adminService.updateUserStatus(id, updateStatusDto, req.user.id);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Obter atividade recente' })
  @ApiResponse({ status: 200, description: 'Atividade obtida com sucesso' })
  async getRecentActivity(
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 100,
  ) {
    return this.adminService.getRecentActivity(limit);
  }

  @Get('export/users')
  @ApiOperation({ summary: 'Exportar usuários para CSV' })
  @ApiResponse({ status: 200, description: 'Exportação realizada com sucesso' })
  async exportUsers(@Res() res: Response) {
    const csvBuffer = await this.adminService.exportUsers();
    
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename=users.csv',
    });
    
    res.send(csvBuffer);
  }
}

