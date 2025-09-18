import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { DocumentType, DocumentSide } from '../entities/document.entity';

export class UploadDocumentDto {
  @ApiProperty({
    description: 'Tipo do documento',
    enum: DocumentType,
    example: DocumentType.RG,
  })
  @IsEnum(DocumentType, { message: 'Tipo de documento inválido' })
  @IsNotEmpty({ message: 'Tipo do documento é obrigatório' })
  type: DocumentType;

  @ApiProperty({
    description: 'Lado do documento',
    enum: DocumentSide,
    example: DocumentSide.FRONT,
  })
  @IsEnum(DocumentSide, { message: 'Lado do documento inválido' })
  @IsNotEmpty({ message: 'Lado do documento é obrigatório' })
  side: DocumentSide;
}

