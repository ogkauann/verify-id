import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  Res,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';

import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Documentos')
@Controller('documents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException('Tipo de arquivo não permitido') as any, false);
        }
        cb(null, true);
      },
      storage: memoryStorage(),
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload de documento' })
  @ApiResponse({ status: 201, description: 'Documento enviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 409, description: 'Documento já enviado' })
  async uploadDocument(
    @Request() req,
    @Body() uploadDto: UploadDocumentDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const ipAddress = req.ip;
    return this.documentsService.uploadDocument(req.user.id, uploadDto, file, ipAddress);
  }

  @Get()
  @ApiOperation({ summary: 'Listar documentos do usuário' })
  @ApiResponse({ status: 200, description: 'Documentos listados com sucesso' })
  async getUserDocuments(@Request() req) {
    return this.documentsService.getUserDocuments(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter documento por ID' })
  @ApiResponse({ status: 200, description: 'Documento obtido com sucesso' })
  @ApiResponse({ status: 404, description: 'Documento não encontrado' })
  async getDocument(@Request() req, @Param('id', ParseUUIDPipe) id: string) {
    return this.documentsService.getDocumentById(id, req.user.id);
  }

  @Get(':id/file')
  @ApiOperation({ summary: 'Download do arquivo do documento' })
  @ApiResponse({ status: 200, description: 'Arquivo obtido com sucesso' })
  @ApiResponse({ status: 404, description: 'Arquivo não encontrado' })
  async getDocumentFile(
    @Request() req,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const fileBuffer = await this.documentsService.getDocumentFile(id, req.user.id);
    
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment',
    });
    
    res.send(fileBuffer);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deletar documento' })
  @ApiResponse({ status: 200, description: 'Documento deletado com sucesso' })
  @ApiResponse({ status: 404, description: 'Documento não encontrado' })
  async deleteDocument(@Request() req, @Param('id', ParseUUIDPipe) id: string) {
    await this.documentsService.deleteDocument(id, req.user.id);
    return { message: 'Documento deletado com sucesso' };
  }
}

