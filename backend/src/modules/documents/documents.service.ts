import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { Document, DocumentType, DocumentSide, DocumentStatus } from './entities/document.entity';
import { AuditService } from '../audit/audit.service';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectQueue('document-processing')
    private documentQueue: Queue,
    private auditService: AuditService,
  ) {}

  async uploadDocument(
    userId: string,
    uploadDto: UploadDocumentDto,
    file: Express.Multer.File,
    ipAddress?: string,
  ): Promise<Document> {
    const { type, side } = uploadDto;

    // Verificar se já existe documento do mesmo tipo e lado
    const existingDocument = await this.documentsRepository.findOne({
      where: { userId, type, side },
    });

    if (existingDocument && existingDocument.status !== DocumentStatus.REJECTED) {
      throw new ConflictException(`Documento ${type} (${side}) já foi enviado`);
    }

    // Validar tipo de arquivo
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Tipo de arquivo não permitido');
    }

    // Validar tamanho do arquivo (máximo 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new BadRequestException('Arquivo muito grande (máximo 10MB)');
    }

    // Gerar hash do arquivo
    const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // Verificar duplicidade
    const duplicateDocument = await this.documentsRepository.findOne({
      where: { fileHash },
    });

    if (duplicateDocument && duplicateDocument.userId !== userId) {
      throw new BadRequestException('Documento duplicado detectado');
    }

    // Salvar arquivo (em produção, usar S3)
    const uploadDir = path.join(process.cwd(), 'uploads', 'documents');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `${userId}_${type}_${side}_${Date.now()}.${file.originalname.split('.').pop()}`;
    const filePath = path.join(uploadDir, fileName);
    
    fs.writeFileSync(filePath, file.buffer);

    // Criar registro no banco
    const document = this.documentsRepository.create({
      userId,
      type,
      side,
      fileName: file.originalname,
      filePath,
      fileSize: file.size,
      mimeType: file.mimetype,
      fileHash,
      status: DocumentStatus.UPLOADED,
    });

    const savedDocument = await this.documentsRepository.save(document);

    // Adicionar à fila de processamento
    await this.documentQueue.add('process-document', {
      documentId: savedDocument.id,
    });

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'DOCUMENT_UPLOADED' as any,
      description: `Documento ${type} (${side}) enviado`,
      metadata: {
        documentId: savedDocument.id,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
      },
      ipAddress,
    });

    return savedDocument;
  }

  async getDocumentById(id: string, userId: string): Promise<Document> {
    const document = await this.documentsRepository.findOne({
      where: { id, userId },
    });

    if (!document) {
      throw new NotFoundException('Documento não encontrado');
    }

    return document;
  }

  async getUserDocuments(userId: string): Promise<Document[]> {
    return this.documentsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async updateDocumentStatus(
    id: string,
    status: DocumentStatus,
    metadata?: any,
    rejectionReason?: string,
  ): Promise<Document> {
    const document = await this.documentsRepository.findOne({ where: { id } });
    
    if (!document) {
      throw new NotFoundException('Documento não encontrado');
    }

    document.status = status;
    document.metadata = metadata;
    document.rejectionReason = rejectionReason;

    return this.documentsRepository.save(document);
  }

  async validateDocumentPair(userId: string, type: DocumentType): Promise<boolean> {
    const frontDocument = await this.documentsRepository.findOne({
      where: { userId, type, side: DocumentSide.FRONT },
    });

    const backDocument = await this.documentsRepository.findOne({
      where: { userId, type, side: DocumentSide.BACK },
    });

    return !!(frontDocument && backDocument && 
             frontDocument.status === DocumentStatus.VERIFIED && 
             backDocument.status === DocumentStatus.VERIFIED);
  }

  async getDocumentFile(documentId: string, userId: string): Promise<Buffer> {
    const document = await this.getDocumentById(documentId, userId);
    
    if (!fs.existsSync(document.filePath)) {
      throw new NotFoundException('Arquivo não encontrado');
    }

    return fs.readFileSync(document.filePath);
  }

  async deleteDocument(id: string, userId: string): Promise<void> {
    const document = await this.getDocumentById(id, userId);
    
    // Remover arquivo físico
    if (fs.existsSync(document.filePath)) {
      fs.unlinkSync(document.filePath);
    }
    
    // Remover do banco
    await this.documentsRepository.remove(document);
  }
}

