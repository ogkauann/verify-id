import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditLog, AuditAction } from './entities/audit-log.entity';
import { CreateAuditLogDto } from './dto/create-audit-log.dto';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(createAuditLogDto: CreateAuditLogDto): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create({
      userId: createAuditLogDto.userId,
      action: createAuditLogDto.action,
      description: createAuditLogDto.description,
      metadata: createAuditLogDto.metadata,
      ipAddress: createAuditLogDto.ipAddress,
      userAgent: createAuditLogDto.userAgent,
      operatorId: createAuditLogDto.operatorId,
      deviceFingerprint: createAuditLogDto.deviceFingerprint,
      sessionExpiresAt: createAuditLogDto.sessionExpiresAt,
    });

    return this.auditLogRepository.save(auditLog);
  }

  async findByUser(userId: string, limit: number = 50): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findByAction(action: AuditAction, limit: number = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { action },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findRecent(limit: number = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<AuditLog[]> {
    return this.auditLogRepository
      .createQueryBuilder('audit_log')
      .where('audit_log.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .orderBy('audit_log.createdAt', 'DESC')
      .getMany();
  }

  async findByIpAddress(ipAddress: string, limit: number = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { ipAddress },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getSecurityEvents(limit: number = 50): Promise<AuditLog[]> {
    const securityActions = [
      AuditAction.LOGIN_FAILED,
      AuditAction.USER_DELETED,
      AuditAction.ADMIN_ACTION,
    ];

    return this.auditLogRepository
      .createQueryBuilder('audit_log')
      .where('audit_log.action IN (:...actions)', { actions: securityActions })
      .orderBy('audit_log.createdAt', 'DESC')
      .take(limit)
      .getMany();
  }

  async getStatistics(): Promise<{
    totalLogs: number;
    todayLogs: number;
    failedLogins: number;
    successfulVerifications: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [totalLogs, todayLogs, failedLogins, successfulVerifications] = await Promise.all([
      this.auditLogRepository.count(),
      this.auditLogRepository.count({
        where: {
          createdAt: {
            $gte: today,
            $lt: tomorrow,
          } as any,
        },
      }),
      this.auditLogRepository.count({
        where: { action: AuditAction.LOGIN_FAILED },
      }),
      this.auditLogRepository.count({
        where: { action: AuditAction.VERIFICATION_APPROVED },
      }),
    ]);

    return {
      totalLogs,
      todayLogs,
      failedLogins,
      successfulVerifications,
    };
  }
}

