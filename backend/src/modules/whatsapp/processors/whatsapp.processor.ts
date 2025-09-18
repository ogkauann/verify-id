import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { ConfigService } from '@nestjs/config';

import { UsersService } from '../../users/users.service';

@Processor('whatsapp-processing')
export class WhatsAppProcessor {
  private readonly logger = new Logger(WhatsAppProcessor.name);

  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {}

  @Process('send-invite-notification')
  async sendInviteNotification(job: Job<{ userId: string; inviteUrl: string; qrCode: string }>) {
    const { userId, inviteUrl, qrCode } = job.data;
    
    try {
      this.logger.log(`Enviando notificação de convite para usuário ${userId}`);

      // Buscar dados do usuário
      const user = await this.usersService.findById(userId);

      // Simular envio de notificação por WhatsApp Business API
      await this.simulateWhatsAppNotification(user.phone, inviteUrl);

      this.logger.log(`Notificação de convite enviada com sucesso para ${user.phone}`);

    } catch (error) {
      this.logger.error(`Erro ao enviar notificação de convite para usuário ${userId}:`, error);
      throw error;
    }
  }

  @Process('send-notification')
  async sendNotification(job: Job<{ userId: string; message: string }>) {
    const { userId, message } = job.data;
    
    try {
      this.logger.log(`Enviando notificação para usuário ${userId}`);

      // Buscar dados do usuário
      const user = await this.usersService.findById(userId);

      // Simular envio de notificação por WhatsApp Business API
      await this.simulateWhatsAppNotification(user.phone, message);

      this.logger.log(`Notificação enviada com sucesso para ${user.phone}`);

    } catch (error) {
      this.logger.error(`Erro ao enviar notificação para usuário ${userId}:`, error);
      throw error;
    }
  }

  private async simulateWhatsAppNotification(phone: string, message: string): Promise<void> {
    // Simular delay de envio
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Em produção, usar WhatsApp Business API real:
    // - Meta WhatsApp Business API
    // - Twilio WhatsApp API
    // - MessageBird WhatsApp API
    
    this.logger.log(`[WHATSAPP SIMULADO] Para: ${phone}`);
    this.logger.log(`[WHATSAPP SIMULADO] Mensagem: ${message}`);
    
    // Exemplo com Meta WhatsApp Business API (descomente e configure):
    /*
    const accessToken = this.configService.get('WHATSAPP_ACCESS_TOKEN');
    const phoneNumberId = this.configService.get('WHATSAPP_PHONE_NUMBER_ID');
    
    const response = await fetch(`https://graph.facebook.com/v18.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone,
        type: 'text',
        text: {
          body: message,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`WhatsApp API error: ${response.statusText}`);
    }
    */
  }
}

