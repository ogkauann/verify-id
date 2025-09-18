import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class UseInviteDto {
  @ApiProperty({
    description: 'Observações adicionais (opcional)',
    example: 'Usuário confirmou entrada no grupo',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

