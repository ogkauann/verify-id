import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Ip,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { OtpService } from './otp.service';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('OTP')
@Controller('otp')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  @Post('send')
  @ApiOperation({ summary: 'Enviar código OTP por SMS' })
  @ApiResponse({ status: 200, description: 'Código OTP enviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou rate limit excedido' })
  async sendOtp(@Request() req, @Body() sendOtpDto: SendOtpDto, @Ip() ipAddress: string) {
    return this.otpService.sendOtp(req.user.id, sendOtpDto.phone, ipAddress);
  }

  @Post('verify')
  @ApiOperation({ summary: 'Verificar código OTP' })
  @ApiResponse({ status: 200, description: 'Código OTP verificado com sucesso' })
  @ApiResponse({ status: 400, description: 'Código OTP inválido ou expirado' })
  async verifyOtp(@Request() req, @Body() verifyOtpDto: VerifyOtpDto, @Ip() ipAddress: string) {
    return this.otpService.verifyOtp(req.user.id, verifyOtpDto.otpCode, ipAddress);
  }

  @Post('resend')
  @ApiOperation({ summary: 'Reenviar código OTP' })
  @ApiResponse({ status: 200, description: 'Código OTP reenviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Rate limit excedido' })
  async resendOtp(@Request() req, @Body() sendOtpDto: SendOtpDto, @Ip() ipAddress: string) {
    return this.otpService.resendOtp(req.user.id, sendOtpDto.phone, ipAddress);
  }

  @Get('status')
  @ApiOperation({ summary: 'Obter status do OTP' })
  @ApiResponse({ status: 200, description: 'Status obtido com sucesso' })
  async getOtpStatus(@Request() req) {
    return this.otpService.getOtpStatus(req.user.id);
  }
}

