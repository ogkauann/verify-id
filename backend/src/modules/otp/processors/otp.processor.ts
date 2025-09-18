import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { ConfigService } from '@nestjs/config';

@Processor('otp-processing')
export class OtpProcessor {
  private readonly logger = new Logger(OtpProcessor.name);

  constructor(private configService: ConfigService) {}

  @Process('send-otp')
  async sendOtp(job: Job<{ userId: string; phone: string; otpCode: string }>) {
    const { userId, phone, otpCode } = job.data;
    
    try {
      this.logger.log(`Enviando OTP ${otpCode} para ${phone} (usuário ${userId})`);

      // Simular envio de SMS (em produção, usar Twilio, AWS SNS, etc.)
      await this.simulateSmsSending(phone, otpCode);

      this.logger.log(`OTP enviado com sucesso para ${phone}`);

    } catch (error) {
      this.logger.error(`Erro ao enviar OTP para ${phone}:`, error);
      throw error;
    }
  }

  private async simulateSmsSending(phone: string, otpCode: string): Promise<void> {
    // Simular delay de envio
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Em produção, usar um serviço real de SMS como:
    // - Twilio
    // - AWS SNS
    // - Azure Communication Services
    // - SendGrid
    
    const smsMessage = `Seu código de verificação é: ${otpCode}. Válido por 5 minutos. Não compartilhe este código.`;
    
    this.logger.log(`[SMS SIMULADO] Para: ${phone}`);
    this.logger.log(`[SMS SIMULADO] Mensagem: ${smsMessage}`);
    
    // Exemplo com Twilio (descomente e configure):
    /*
    const accountSid = this.configService.get('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get('TWILIO_AUTH_TOKEN');
    const client = require('twilio')(accountSid, authToken);

    await client.messages.create({
      body: smsMessage,
      from: this.configService.get('TWILIO_PHONE_NUMBER'),
      to: phone,
    });
    */
  }
}

