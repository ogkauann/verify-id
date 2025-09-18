import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString, MinLength, Matches } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({
    description: 'Nome completo do usuário',
    example: 'João Silva Santos',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Nome deve ter pelo menos 2 caracteres' })
  fullName?: string;

  @ApiProperty({
    description: 'Data de nascimento',
    example: '1990-01-01',
    required: false,
  })
  @IsOptional()
  @IsDateString({}, { message: 'Data de nascimento deve estar no formato ISO' })
  birthDate?: string;

  @ApiProperty({
    description: 'CPF do usuário',
    example: '12345678901',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{11}$/, {
    message: 'CPF deve conter exatamente 11 dígitos',
  })
  cpf?: string;

  @ApiProperty({
    description: 'Endereço completo do usuário',
    example: 'Rua das Flores, 123, Centro, São Paulo - SP, 01234-567',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'Endereço deve ter pelo menos 10 caracteres' })
  address?: string;
}

