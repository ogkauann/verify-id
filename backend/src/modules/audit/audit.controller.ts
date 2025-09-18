import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditAction } from './entities/audit-log.entity';

@ApiTags('Auditoria')
@Controller('audit')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('my-logs')
  @ApiOperation({ summary: 'Obter logs do usuário logado' })
  @ApiResponse({ status: 200, description: 'Logs obtidos com sucesso' })
  async getMyLogs(
    @Request() req,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
  ) {
    return this.auditService.findByUser(req.user.id, limit);
  }

  @Get('security-events')
  @ApiOperation({ summary: 'Obter eventos de segurança (admin)' })
  @ApiResponse({ status: 200, description: 'Eventos de segurança obtidos com sucesso' })
  async getSecurityEvents(
    @Request() req,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
  ) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new Error('Acesso negado');
    }
    
    return this.auditService.getSecurityEvents(limit);
  }

  @Get('recent')
  @ApiOperation({ summary: 'Obter logs recentes (admin)' })
  @ApiResponse({ status: 200, description: 'Logs recentes obtidos com sucesso' })
  async getRecentLogs(
    @Request() req,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 100,
  ) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new Error('Acesso negado');
    }
    
    return this.auditService.findRecent(limit);
  }

  @Get('by-action')
  @ApiOperation({ summary: 'Obter logs por ação (admin)' })
  @ApiResponse({ status: 200, description: 'Logs obtidos com sucesso' })
  async getLogsByAction(
    @Request() req,
    @Query('action') action: AuditAction,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 100,
  ) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new Error('Acesso negado');
    }
    
    return this.auditService.findByAction(action, limit);
  }

  @Get('by-ip')
  @ApiOperation({ summary: 'Obter logs por IP (admin)' })
  @ApiResponse({ status: 200, description: 'Logs obtidos com sucesso' })
  async getLogsByIp(
    @Request() req,
    @Query('ip') ipAddress: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 100,
  ) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new Error('Acesso negado');
    }
    
    return this.auditService.findByIpAddress(ipAddress, limit);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Obter estatísticas de auditoria (admin)' })
  @ApiResponse({ status: 200, description: 'Estatísticas obtidas com sucesso' })
  async getStatistics(@Request() req) {
    // Verificar se é admin
    if (req.user.role !== 'admin') {
      throw new Error('Acesso negado');
    }
    
    return this.auditService.getStatistics();
  }
}

