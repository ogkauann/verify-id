import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThan } from 'typeorm';

import { User, UserStatus } from '../users/entities/user.entity';
import { Verification, VerificationStatus } from '../verification/entities/verification.entity';
import { Document, DocumentStatus } from '../documents/entities/document.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { AuditService } from '../audit/audit.service';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { ReviewDocumentDto } from './dto/review-document.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Verification)
    private verificationRepository: Repository<Verification>,
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    private auditService: AuditService,
  ) {}

  async getDashboardStats(): Promise<{
    totalUsers: number;
    verifiedUsers: number;
    pendingVerifications: number;
    pendingDocuments: number;
    todayRegistrations: number;
    rejectedVerifications: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalUsers,
      verifiedUsers,
      pendingVerifications,
      pendingDocuments,
      todayRegistrations,
      rejectedVerifications,
    ] = await Promise.all([
      this.usersRepository.count(),
      this.usersRepository.count({ where: { status: UserStatus.VERIFIED } }),
      this.verificationRepository.count({ where: { status: VerificationStatus.UNDER_REVIEW } }),
      this.documentsRepository.count({ where: { status: DocumentStatus.PROCESSING } }),
      this.usersRepository.count({
        where: {
          createdAt: Between(today, tomorrow),
        },
      }),
      this.verificationRepository.count({ where: { status: VerificationStatus.REJECTED } }),
    ]);

    return {
      totalUsers,
      verifiedUsers,
      pendingVerifications,
      pendingDocuments,
      todayRegistrations,
      rejectedVerifications,
    };
  }

  async getPendingVerifications(limit: number = 50): Promise<Verification[]> {
    return this.verificationRepository.find({
      where: { status: VerificationStatus.UNDER_REVIEW },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  async getPendingDocuments(limit: number = 50): Promise<Document[]> {
    return this.documentsRepository.find({
      where: { status: DocumentStatus.PROCESSING },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  async reviewVerification(
    verificationId: string,
    reviewDto: ReviewVerificationDto,
    reviewerId: string,
  ): Promise<Verification> {
    const verification = await this.verificationRepository.findOne({
      where: { id: verificationId },
      relations: ['user'],
    });

    if (!verification) {
      throw new NotFoundException('Verificação não encontrada');
    }

    if (verification.status !== VerificationStatus.UNDER_REVIEW) {
      throw new BadRequestException('Verificação não está em revisão');
    }

    // Atualizar verificação
    verification.status = reviewDto.approved ? VerificationStatus.APPROVED : VerificationStatus.REJECTED;
    verification.reviewerId = reviewerId;
    verification.reviewedAt = new Date();
    verification.notes = reviewDto.notes;
    verification.rejectionReason = reviewDto.rejectionReason;

    const savedVerification = await this.verificationRepository.save(verification);

    // Se aprovado, atualizar status do usuário
    if (reviewDto.approved) {
      await this.usersRepository.update(verification.userId, {
        status: UserStatus.VERIFIED,
      });
    }

    // Log de auditoria
    await this.auditService.log({
      userId: verification.userId,
      action: reviewDto.approved ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED' as any,
      description: `Verificação ${reviewDto.approved ? 'aprovada' : 'rejeitada'} por admin`,
      metadata: {
        verificationId: verification.id,
        reviewerId,
        notes: reviewDto.notes,
        rejectionReason: reviewDto.rejectionReason,
      },
      operatorId: reviewerId,
    });

    return savedVerification;
  }

  async reviewDocument(
    documentId: string,
    reviewDto: ReviewDocumentDto,
    reviewerId: string,
  ): Promise<Document> {
    const document = await this.documentsRepository.findOne({
      where: { id: documentId },
      relations: ['user'],
    });

    if (!document) {
      throw new NotFoundException('Documento não encontrado');
    }

    if (document.status !== DocumentStatus.PROCESSING) {
      throw new BadRequestException('Documento não está em processamento');
    }

    // Atualizar documento
    document.status = reviewDto.approved ? DocumentStatus.VERIFIED : DocumentStatus.REJECTED;
    document.validationResults = {
      ...document.validationResults,
      manualReview: {
        approved: reviewDto.approved,
        reviewerId,
        reviewedAt: new Date(),
        notes: reviewDto.notes,
      },
    };
    document.rejectionReason = reviewDto.rejectionReason;

    const savedDocument = await this.documentsRepository.save(document);

    // Log de auditoria
    await this.auditService.log({
      userId: document.userId,
      action: reviewDto.approved ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_REJECTED' as any,
      description: `Documento ${reviewDto.approved ? 'verificado' : 'rejeitado'} por admin`,
      metadata: {
        documentId: document.id,
        reviewerId,
        notes: reviewDto.notes,
        rejectionReason: reviewDto.rejectionReason,
      },
      operatorId: reviewerId,
    });

    return savedDocument;
  }

  async updateUserStatus(
    userId: string,
    updateStatusDto: UpdateUserStatusDto,
    operatorId: string,
  ): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Atualizar status
    user.status = updateStatusDto.status as UserStatus;

    const savedUser = await this.usersRepository.save(user);

    // Log de auditoria
    await this.auditService.log({
      userId: user.id,
      action: 'ADMIN_ACTION' as any,
      description: `Status do usuário alterado para ${updateStatusDto.status}`,
      metadata: {
        previousStatus: user.status,
        newStatus: updateStatusDto.status,
        reason: updateStatusDto.reason,
      },
      operatorId,
    });

    return savedUser;
  }

  async getUsers(page: number = 1, limit: number = 50, status?: UserStatus): Promise<{
    users: User[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const queryBuilder = this.usersRepository.createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC');

    if (status) {
      queryBuilder.where('user.status = :status', { status });
    }

    const [users, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getUserDetails(userId: string): Promise<{
    user: User;
    verifications: Verification[];
    documents: Document[];
    auditLogs: AuditLog[];
  }> {
    const [user, verifications, documents, auditLogs] = await Promise.all([
      this.usersRepository.findOne({ where: { id: userId } }),
      this.verificationRepository.find({
        where: { userId },
        order: { createdAt: 'DESC' },
      }),
      this.documentsRepository.find({
        where: { userId },
        order: { createdAt: 'DESC' },
      }),
      this.auditLogRepository.find({
        where: { userId },
        order: { createdAt: 'DESC' },
        take: 20,
      }),
    ]);

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return {
      user,
      verifications,
      documents,
      auditLogs,
    };
  }

  async getRecentActivity(limit: number = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async exportUsers(): Promise<Buffer> {
    const users = await this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });

    // Simular exportação CSV
    const csvHeaders = 'ID,Email,Phone,Full Name,Status,Email Verified,Phone Verified,Created At\n';
    const csvRows = users.map(user => 
      `${user.id},${user.email},${user.phone},${user.fullName || ''},${user.status},${user.emailVerified},${user.phoneVerified},${user.createdAt.toISOString()}`
    ).join('\n');

    return Buffer.from(csvHeaders + csvRows, 'utf-8');
  }
}
