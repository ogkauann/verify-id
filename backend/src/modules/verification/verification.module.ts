import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';

import { VerificationService } from './verification.service';
import { VerificationController } from './verification.controller';
import { Verification } from './entities/verification.entity';
import { FaceVerificationProcessor } from './processors/face-verification.processor';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Verification]),
    BullModule.registerQueue({
      name: 'face-verification',
    }),
    AuditModule,
    UsersModule,
    DocumentsModule,
  ],
  providers: [VerificationService, FaceVerificationProcessor],
  controllers: [VerificationController],
  exports: [VerificationService],
})
export class VerificationModule {}

