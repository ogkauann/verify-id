import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule } from '@nestjs/config';

import { OtpService } from './otp.service';
import { OtpController } from './otp.controller';
import { OtpProcessor } from './processors/otp.processor';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'otp-processing',
    }),
    AuditModule,
    UsersModule,
  ],
  providers: [OtpService, OtpProcessor],
  controllers: [OtpController],
  exports: [OtpService],
})
export class OtpModule {}

