import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class SendOtpDto {
  @ApiProperty({
    description: 'Número de telefone (formato brasileiro)',
    example: '+5511999999999',
  })
  @IsString()
  @IsNotEmpty({ message: 'Telefone é obrigatório' })
  @Matches(/^\+55\d{10,11}$/, {
    message: 'Telefone deve estar no formato brasileiro (+55XXXXXXXXXXX)',
  })
  phone: string;
}

