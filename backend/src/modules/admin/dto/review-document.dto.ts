import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class ReviewDocumentDto {
  @ApiProperty({
    description: 'Se o documento foi aprovado',
    example: true,
  })
  @IsBoolean({ message: 'Aprovação deve ser um valor booleano' })
  @IsNotEmpty({ message: 'Aprovação é obrigatória' })
  approved: boolean;

  @ApiProperty({
    description: 'Notas do revisor',
    example: 'Documento legível e autêntico',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Motivo da rejeição (se aplicável)',
    example: 'Documento ilegível ou suspeito',
    required: false,
  })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

