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

import { Verification, VerificationStatus, VerificationType } from './entities/verification.entity';
import { AuditService } from '../audit/audit.service';
import { DocumentsService } from '../documents/documents.service';
import { SubmitSelfieDto } from './dto/submit-selfie.dto';
import { SubmitLivenessDto } from './dto/submit-liveness.dto';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(Verification)
    private verificationRepository: Repository<Verification>,
    @InjectQueue('face-verification')
    private faceVerificationQueue: Queue,
    private auditService: AuditService,
    private documentsService: DocumentsService,
  ) {}

  async startVerification(userId: string, type: VerificationType): Promise<Verification> {
    // Verificar se já existe verificação ativa
    const existingVerification = await this.verificationRepository.findOne({
      where: { userId, type, status: VerificationStatus.PENDING },
    });

    if (existingVerification) {
      throw new ConflictException('Verificação já em andamento');
    }

    // Criar nova verificação
    const verification = this.verificationRepository.create({
      userId,
      type,
      status: VerificationStatus.PENDING,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutos
    });

    const savedVerification = await this.verificationRepository.save(verification);

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'VERIFICATION_STARTED' as any,
      description: `Verificação ${type} iniciada`,
      metadata: {
        verificationId: savedVerification.id,
        type,
      },
    });

    return savedVerification;
  }

  async submitSelfie(
    userId: string,
    submitSelfieDto: SubmitSelfieDto,
    file: Express.Multer.File,
    ipAddress?: string,
  ): Promise<Verification> {
    const { verificationId } = submitSelfieDto;

    // Buscar verificação
    const verification = await this.verificationRepository.findOne({
      where: { id: verificationId, userId },
    });

    if (!verification) {
      throw new NotFoundException('Verificação não encontrada');
    }

    if (verification.status !== VerificationStatus.PENDING) {
      throw new BadRequestException('Verificação não está pendente');
    }

    // Validar arquivo
    this.validateImageFile(file);

    // Gerar hash do arquivo
    const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // Verificar duplicidade
    const duplicateVerification = await this.verificationRepository.findOne({
      where: { metadata: { selfieHash: fileHash } },
    });

    if (duplicateVerification && duplicateVerification.userId !== userId) {
      throw new BadRequestException('Selfie duplicada detectada');
    }

    // Salvar arquivo (em produção, usar S3)
    const fileName = `selfie_${userId}_${verificationId}_${Date.now()}.jpg`;
    const filePath = await this.saveFile(file.buffer, fileName, 'selfies');

    // Atualizar verificação
    verification.metadata = {
      ...verification.metadata,
      selfiePath: filePath,
      selfieHash: fileHash,
      selfieSize: file.size,
      selfieMimeType: file.mimetype,
    };

    const savedVerification = await this.verificationRepository.save(verification);

    // Adicionar à fila de processamento
    await this.faceVerificationQueue.add('process-selfie', {
      verificationId: savedVerification.id,
    });

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'VERIFICATION_STARTED' as any,
      description: 'Selfie enviada para verificação',
      metadata: {
        verificationId: savedVerification.id,
        fileName: file.originalname,
        fileSize: file.size,
      },
      ipAddress,
    });

    return savedVerification;
  }

  async submitLiveness(
    userId: string,
    submitLivenessDto: SubmitLivenessDto,
    files: Express.Multer.File[],
    ipAddress?: string,
  ): Promise<Verification> {
    const { verificationId } = submitLivenessDto;

    // Buscar verificação
    const verification = await this.verificationRepository.findOne({
      where: { id: verificationId, userId },
    });

    if (!verification) {
      throw new NotFoundException('Verificação não encontrada');
    }

    if (verification.status !== VerificationStatus.PENDING) {
      throw new BadRequestException('Verificação não está pendente');
    }

    // Validar arquivos
    if (files.length < 2) {
      throw new BadRequestException('Pelo menos 2 frames são necessários para liveness');
    }

    files.forEach(file => this.validateVideoFile(file));

    // Salvar arquivos
    const livenessFrames = [];
    for (const file of files) {
      const fileName = `liveness_${userId}_${verificationId}_${Date.now()}_${Math.random()}.jpg`;
      const filePath = await this.saveFile(file.buffer, fileName, 'liveness');
      livenessFrames.push({
        path: filePath,
        hash: crypto.createHash('sha256').update(file.buffer).digest('hex'),
        size: file.size,
      });
    }

    // Atualizar verificação
    verification.metadata = {
      ...verification.metadata,
      livenessFrames,
    };

    const savedVerification = await this.verificationRepository.save(verification);

    // Adicionar à fila de processamento
    await this.faceVerificationQueue.add('process-liveness', {
      verificationId: savedVerification.id,
    });

    // Log de auditoria
    await this.auditService.log({
      userId,
      action: 'VERIFICATION_STARTED' as any,
      description: 'Liveness enviado para verificação',
      metadata: {
        verificationId: savedVerification.id,
        frameCount: files.length,
      },
      ipAddress,
    });

    return savedVerification;
  }

  async getVerificationStatus(userId: string, verificationId: string): Promise<Verification> {
    const verification = await this.verificationRepository.findOne({
      where: { id: verificationId, userId },
    });

    if (!verification) {
      throw new NotFoundException('Verificação não encontrada');
    }

    return verification;
  }

  async getUserVerifications(userId: string): Promise<Verification[]> {
    return this.verificationRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async canStartCompleteVerification(userId: string): Promise<boolean> {
    // Verificar se usuário tem documentos verificados
    const hasVerifiedDocuments = await this.documentsService.validateDocumentPair(userId, 'rg' as any);
    
    // Verificar se não há verificação completa em andamento
    const existingCompleteVerification = await this.verificationRepository.findOne({
      where: { userId, type: VerificationType.COMPLETE, status: VerificationStatus.PENDING },
    });

    return hasVerifiedDocuments && !existingCompleteVerification;
  }

  private validateImageFile(file: Express.Multer.File): void {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Tipo de arquivo não permitido para selfie');
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new BadRequestException('Arquivo muito grande (máximo 5MB)');
    }
  }

  private validateVideoFile(file: Express.Multer.File): void {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'video/mp4', 'video/webm'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Tipo de arquivo não permitido para liveness');
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new BadRequestException('Arquivo muito grande (máximo 10MB)');
    }
  }

  private async saveFile(buffer: Buffer, fileName: string, folder: string): Promise<string> {
    const fs = require('fs');
    const path = require('path');
    
    const uploadDir = path.join(process.cwd(), 'uploads', folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, buffer);
    
    return filePath;
  }
}

