import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';

import { AuditService } from '../audit/audit.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class WhatsAppService {
  private inviteStorage = new Map<string, {
    userId: string;
    groupId: string;
    inviteUrl: string;
    qrCode: string;
    expiresAt: Date;
    used: boolean;
    usedAt?: Date;
  }>();

  constructor(
    @InjectQueue('whatsapp-processing')
    private whatsappQueue: Queue,
    private configService: ConfigService,
    private auditService: AuditService,
    private usersService: UsersService,
  ) {}

  async generateInvite(userId: string, ipAddress?: string): Promise<{
    inviteUrl: string;
    qrCode: string;
    expiresAt: Date;
  }> {
    // Verificar se usuário já tem convite ativo
    const existingInvite = this.findActiveInviteByUserId(userId);
    
    if (existingInvite) {
      return {
        inviteUrl: existingInvite.inviteUrl,
        qrCode: existingInvite.qrCode,
        expiresAt: existingInvite.expiresAt,
      };
    }

    // Gerar ID único para o convite
    const inviteId = crypto.randomUUID();
    
    // Gerar URL do convite (em produção, usar URL real do WhatsApp)
    const baseUrl = this.configService.get('WHATSAPP_INVITE_BASE_URL', 'https://chat.whatsapp.com/');
    const groupId = this.configService.get('WHATSAPP_GROUP_ID', 'INVALID_GROUP_ID');
    const inviteUrl = `${baseUrl}${groupId}?invite=${inviteId}`;

    // Gerar QR Code
    const qrCode = await QRCode.toDataURL(inviteUrl, {
      width: 256,
      margin: 2,
    });

    // Definir expiração (24 horas)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Armazenar convite
    this.inviteStorage.set(inviteId, {
      userId,
      groupId,
      inviteUrl,
      qrCode,
      expiresAt,
      used: false,
    });

    // Adicionar à fila de processamento para notificação
    await this.whatsappQueue.add('send-invite-notification', {
      userId,
      inviteUrl,
      qrCode,
    });

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'WHATSAPP_INVITE_SENT' as any,
      description: 'Convite para grupo WhatsApp gerado',
      metadata: {
        inviteId,
        inviteUrl,
        expiresAt,
      },
      ipAddress,
    });

    return {
      inviteUrl,
      qrCode,
      expiresAt,
    };
  }

  async validateInvite(inviteId: string, phone: string): Promise<{
    valid: boolean;
    userId?: string;
    groupId?: string;
  }> {
    const invite = this.inviteStorage.get(inviteId);

    if (!invite) {
      return { valid: false };
    }

    if (invite.used) {
      return { valid: false };
    }

    if (new Date() > invite.expiresAt) {
      return { valid: false };
    }

    // Verificar se o telefone corresponde ao usuário
    const user = await this.usersService.findById(invite.userId);
    
    if (user.phone !== phone) {
      return { valid: false };
    }

    return {
      valid: true,
      userId: invite.userId,
      groupId: invite.groupId,
    };
  }

  async useInvite(inviteId: string, userId: string, ipAddress?: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const invite = this.inviteStorage.get(inviteId);

    if (!invite) {
      throw new NotFoundException('Convite não encontrado');
    }

    if (invite.userId !== userId) {
      throw new BadRequestException('Convite não pertence a este usuário');
    }

    if (invite.used) {
      throw new BadRequestException('Convite já foi utilizado');
    }

    if (new Date() > invite.expiresAt) {
      throw new BadRequestException('Convite expirado');
    }

    // Marcar convite como usado
    invite.used = true;
    invite.usedAt = new Date();
    this.inviteStorage.set(inviteId, invite);

    // Atualizar usuário
    await this.usersService.updateWhatsappGroup(userId, invite.groupId);

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'WHATSAPP_INVITE_USED' as any,
      description: 'Convite para grupo WhatsApp utilizado',
      metadata: {
        inviteId,
        groupId: invite.groupId,
        usedAt: invite.usedAt,
      },
      ipAddress,
    });

    return {
      success: true,
      message: 'Convite utilizado com sucesso',
    };
  }

  async getUserInvite(userId: string): Promise<{
    hasInvite: boolean;
    inviteUrl?: string;
    qrCode?: string;
    expiresAt?: Date;
    used?: boolean;
    usedAt?: Date;
  }> {
    const invite = this.findActiveInviteByUserId(userId);

    if (!invite) {
      return { hasInvite: false };
    }

    return {
      hasInvite: true,
      inviteUrl: invite.inviteUrl,
      qrCode: invite.qrCode,
      expiresAt: invite.expiresAt,
      used: invite.used,
      usedAt: invite.usedAt,
    };
  }

  async sendNotification(userId: string, message: string): Promise<void> {
    await this.whatsappQueue.add('send-notification', {
      userId,
      message,
    });
  }

  private findActiveInviteByUserId(userId: string): any {
    for (const [inviteId, invite] of this.inviteStorage.entries()) {
      if (invite.userId === userId && !invite.used && new Date() < invite.expiresAt) {
        return invite;
      }
    }
    return null;
  }

  async cleanupExpiredInvites(): Promise<void> {
    const now = new Date();
    
    for (const [inviteId, invite] of this.inviteStorage.entries()) {
      if (now > invite.expiresAt) {
        this.inviteStorage.delete(inviteId);
      }
    }
  }
}

