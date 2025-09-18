import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { VerificationType } from '../entities/verification.entity';

export class StartVerificationDto {
  @ApiProperty({
    description: 'Tipo de verificação',
    enum: VerificationType,
    example: VerificationType.FACIAL,
  })
  @IsEnum(VerificationType, { message: 'Tipo de verificação inválido' })
  @IsNotEmpty({ message: 'Tipo de verificação é obrigatório' })
  type: VerificationType;
}

