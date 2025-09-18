import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({
    description: 'Código OTP de 6 dígitos',
    example: '123456',
    minLength: 6,
    maxLength: 6,
  })
  @IsString()
  @IsNotEmpty({ message: 'Código OTP é obrigatório' })
  @Length(6, 6, { message: 'Código OTP deve ter exatamente 6 dígitos' })
  otpCode: string;
}

