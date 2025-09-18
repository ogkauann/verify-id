import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, IsOptional, IsNotEmpty } from 'class-validator';
import { UserStatus } from '../../users/entities/user.entity';

export class UpdateUserStatusDto {
  @ApiProperty({
    description: 'Novo status do usuário',
    enum: UserStatus,
    example: UserStatus.VERIFIED,
  })
  @IsEnum(UserStatus, { message: 'Status inválido' })
  @IsNotEmpty({ message: 'Status é obrigatório' })
  status: UserStatus;

  @ApiProperty({
    description: 'Motivo da alteração de status',
    example: 'Usuário aprovado após verificação completa',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

