import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

import { AuditService } from '../audit/audit.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class OtpService {
  private otpStorage = new Map<string, {
    code: string;
    expiresAt: Date;
    attempts: number;
    verified: boolean;
  }>();

  constructor(
    @InjectQueue('otp-processing')
    private otpQueue: Queue,
    private configService: ConfigService,
    private auditService: AuditService,
    private usersService: UsersService,
  ) {}

  async sendOtp(userId: string, phone: string, ipAddress?: string): Promise<{ success: boolean; message: string }> {
    // Verificar rate limiting
    const rateLimitKey = `otp_rate_limit_${userId}`;
    const lastSent = this.otpStorage.get(rateLimitKey);
    
    if (lastSent && new Date() < new Date(lastSent.expiresAt.getTime() + 60000)) { // 1 minuto
      throw new BadRequestException('Aguarde antes de solicitar um novo código');
    }

    // Gerar código OTP
    const otpCode = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutos

    // Armazenar OTP
    this.otpStorage.set(userId, {
      code: otpCode,
      expiresAt,
      attempts: 0,
      verified: false,
    });

    // Armazenar rate limit
    this.otpStorage.set(rateLimitKey, {
      code: '',
      expiresAt: new Date(Date.now() + 60000), // 1 minuto
      attempts: 0,
      verified: false,
    });

    // Adicionar à fila de envio
    await this.otpQueue.add('send-otp', {
      userId,
      phone,
      otpCode,
    });

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'OTP_SENT' as any,
      description: 'Código OTP enviado por SMS',
      metadata: {
        phone: this.maskPhone(phone),
        expiresAt,
      },
      ipAddress,
    });

    return {
      success: true,
      message: 'Código OTP enviado com sucesso',
    };
  }

  async verifyOtp(userId: string, otpCode: string, ipAddress?: string): Promise<{ success: boolean; message: string }> {
    const storedOtp = this.otpStorage.get(userId);

    if (!storedOtp) {
      throw new BadRequestException('Código OTP não encontrado ou expirado');
    }

    if (storedOtp.verified) {
      throw new BadRequestException('Código OTP já foi verificado');
    }

    if (new Date() > storedOtp.expiresAt) {
      this.otpStorage.delete(userId);
      throw new BadRequestException('Código OTP expirado');
    }

    if (storedOtp.attempts >= 3) {
      this.otpStorage.delete(userId);
      throw new BadRequestException('Número máximo de tentativas excedido');
    }

    // Verificar código
    if (storedOtp.code !== otpCode) {
      storedOtp.attempts++;
      this.otpStorage.set(userId, storedOtp);
      
      // Log de tentativa falhada
      await this.auditService.log({
        userId,
        action: 'LOGIN_FAILED' as any,
        description: 'Tentativa de verificação OTP falhada',
        metadata: {
          attempts: storedOtp.attempts,
          maxAttempts: 3,
        },
        ipAddress,
      });

      throw new BadRequestException(`Código OTP inválido. Tentativas restantes: ${3 - storedOtp.attempts}`);
    }

    // Marcar como verificado
    storedOtp.verified = true;
    this.otpStorage.set(userId, storedOtp);

    // Atualizar usuário
    await this.usersService.updateVerificationStatus(userId, undefined, true);

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'OTP_VERIFIED' as any,
      description: 'Código OTP verificado com sucesso',
      metadata: {
        verifiedAt: new Date(),
      },
      ipAddress,
    });

    // Limpar OTP após verificação
    setTimeout(() => {
      this.otpStorage.delete(userId);
    }, 300000); // 5 minutos

    return {
      success: true,
      message: 'Código OTP verificado com sucesso',
    };
  }

  async resendOtp(userId: string, phone: string, ipAddress?: string): Promise<{ success: boolean; message: string }> {
    // Verificar se já existe OTP pendente
    const existingOtp = this.otpStorage.get(userId);
    
    if (existingOtp && !existingOtp.verified && new Date() < existingOtp.expiresAt) {
      // Permitir reenvio apenas se já passou 1 minuto
      const timeSinceLastSent = Date.now() - (existingOtp.expiresAt.getTime() - 5 * 60 * 1000);
      if (timeSinceLastSent < 60000) { // 1 minuto
        throw new BadRequestException('Aguarde 1 minuto antes de solicitar um novo código');
      }
    }

    return this.sendOtp(userId, phone, ipAddress);
  }

  private generateOtpCode(): string {
    // Gerar código de 6 dígitos
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private maskPhone(phone: string): string {
    // Mascarar número de telefone para logs
    if (phone.length >= 4) {
      return phone.substring(0, 2) + '*'.repeat(phone.length - 4) + phone.substring(phone.length - 2);
    }
    return phone;
  }

  async getOtpStatus(userId: string): Promise<{
    hasOtp: boolean;
    attempts: number;
    maxAttempts: number;
    expiresAt?: Date;
    verified: boolean;
  }> {
    const storedOtp = this.otpStorage.get(userId);
    
    if (!storedOtp) {
      return {
        hasOtp: false,
        attempts: 0,
        maxAttempts: 3,
        verified: false,
      };
    }

    return {
      hasOtp: true,
      attempts: storedOtp.attempts,
      maxAttempts: 3,
      expiresAt: storedOtp.expiresAt,
      verified: storedOtp.verified,
    };
  }
}

