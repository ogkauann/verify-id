import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class ReviewVerificationDto {
  @ApiProperty({
    description: 'Se a verificação foi aprovada',
    example: true,
  })
  @IsBoolean({ message: 'Aprovação deve ser um valor booleano' })
  @IsNotEmpty({ message: 'Aprovação é obrigatória' })
  approved: boolean;

  @ApiProperty({
    description: 'Notas do revisor',
    example: 'Verificação aprovada após análise manual',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Motivo da rejeição (se aplicável)',
    example: 'Qualidade da selfie insuficiente',
    required: false,
  })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

