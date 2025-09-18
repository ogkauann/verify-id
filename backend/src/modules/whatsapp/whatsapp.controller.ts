import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  Ip,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { WhatsAppService } from './whatsapp.service';
import { UseInviteDto } from './dto/use-invite.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('WhatsApp')
@Controller('whatsapp')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WhatsAppController {
  constructor(private readonly whatsappService: WhatsAppService) {}

  @Post('generate-invite')
  @ApiOperation({ summary: 'Gerar convite para grupo WhatsApp' })
  @ApiResponse({ status: 201, description: 'Convite gerado com sucesso' })
  @ApiResponse({ status: 400, description: 'Usuário não está elegível para convite' })
  async generateInvite(@Request() req, @Ip() ipAddress: string) {
    return this.whatsappService.generateInvite(req.user.id, ipAddress);
  }

  @Get('my-invite')
  @ApiOperation({ summary: 'Obter convite do usuário' })
  @ApiResponse({ status: 200, description: 'Convite obtido com sucesso' })
  async getUserInvite(@Request() req) {
    return this.whatsappService.getUserInvite(req.user.id);
  }

  @Post('use-invite/:inviteId')
  @ApiOperation({ summary: 'Utilizar convite para entrar no grupo' })
  @ApiResponse({ status: 200, description: 'Convite utilizado com sucesso' })
  @ApiResponse({ status: 400, description: 'Convite inválido ou expirado' })
  @ApiResponse({ status: 404, description: 'Convite não encontrado' })
  async useInvite(
    @Request() req,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
    @Body() useInviteDto: UseInviteDto,
    @Ip() ipAddress: string,
  ) {
    return this.whatsappService.useInvite(inviteId, req.user.id, ipAddress);
  }

  @Get('validate-invite/:inviteId')
  @ApiOperation({ summary: 'Validar convite (endpoint público)' })
  @ApiResponse({ status: 200, description: 'Convite validado com sucesso' })
  async validateInvite(
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
    @Body() body: { phone: string },
  ) {
    return this.whatsappService.validateInvite(inviteId, body.phone);
  }
}

