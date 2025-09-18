import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';

import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { Document } from './entities/document.entity';
import { DocumentProcessor } from './processors/document.processor';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Document]),
    BullModule.registerQueue({
      name: 'document-processing',
    }),
    AuditModule,
  ],
  providers: [DocumentsService, DocumentProcessor],
  controllers: [DocumentsController],
  exports: [DocumentsService],
})
export class DocumentsModule {}

