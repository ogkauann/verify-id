import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum AuditAction {
  USER_CREATED = 'user_created',
  USER_UPDATED = 'user_updated',
  USER_DELETED = 'user_deleted',
  LOGIN_SUCCESS = 'login_success',
  LOGIN_FAILED = 'login_failed',
  DOCUMENT_UPLOADED = 'document_uploaded',
  DOCUMENT_VERIFIED = 'document_verified',
  DOCUMENT_REJECTED = 'document_rejected',
  VERIFICATION_STARTED = 'verification_started',
  VERIFICATION_APPROVED = 'verification_approved',
  VERIFICATION_REJECTED = 'verification_rejected',
  OTP_SENT = 'otp_sent',
  OTP_VERIFIED = 'otp_verified',
  WHATSAPP_INVITE_SENT = 'whatsapp_invite_sent',
  WHATSAPP_INVITE_USED = 'whatsapp_invite_used',
  ADMIN_ACTION = 'admin_action',
}

@Entity('audit_logs')
@Index(['userId'])
@Index(['action'])
@Index(['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  userId: string;

  @Column({
    type: 'enum',
    enum: AuditAction,
  })
  action: AuditAction;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ nullable: true })
  operatorId: string;

  @Column({ type: 'jsonb', nullable: true })
  deviceFingerprint: any;

  @Column({ type: 'timestamp', nullable: true })
  sessionExpiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
