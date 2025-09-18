import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bull';

import { Verification, VerificationStatus } from '../entities/verification.entity';
import { AuditService } from '../../audit/audit.service';

@Processor('face-verification')
export class FaceVerificationProcessor {
  private readonly logger = new Logger(FaceVerificationProcessor.name);

  constructor(
    @InjectRepository(Verification)
    private verificationRepository: Repository<Verification>,
    private auditService: AuditService,
  ) {}

  @Process('process-selfie')
  async processSelfie(job: Job<{ verificationId: string }>) {
    const { verificationId } = job.data;
    
    try {
      this.logger.log(`Processando selfie ${verificationId}`);

      const verification = await this.verificationRepository.findOne({
        where: { id: verificationId },
      });

      if (!verification) {
        throw new Error(`Verificação ${verificationId} não encontrada`);
      }

      // Simular análise de qualidade da selfie
      const qualityAnalysis = await this.analyzeSelfieQuality(verification);

      // Atualizar verificação
      verification.metadata = {
        ...verification.metadata,
        qualityAnalysis,
      };

      if (qualityAnalysis.isValid) {
        verification.status = VerificationStatus.UNDER_REVIEW;
        verification.confidenceScore = qualityAnalysis.confidenceScore;
      } else {
        verification.status = VerificationStatus.REJECTED;
        verification.rejectionReason = qualityAnalysis.rejectionReason;
      }

      await this.verificationRepository.save(verification);

      // Log de auditoria
      await this.auditService.log({
        userId: verification.userId,
        action: verification.status === VerificationStatus.UNDER_REVIEW 
          ? 'VERIFICATION_APPROVED' 
          : 'VERIFICATION_REJECTED' as any,
        description: `Selfie ${verification.status === VerificationStatus.UNDER_REVIEW ? 'aprovada' : 'rejeitada'}`,
        metadata: {
          verificationId: verification.id,
          confidenceScore: qualityAnalysis.confidenceScore,
          rejectionReason: qualityAnalysis.rejectionReason,
        },
      });

      this.logger.log(`Selfie ${verificationId} processada com sucesso`);

    } catch (error) {
      this.logger.error(`Erro ao processar selfie ${verificationId}:`, error);

      const verification = await this.verificationRepository.findOne({
        where: { id: verificationId },
      });

      if (verification) {
        verification.status = VerificationStatus.REJECTED;
        verification.rejectionReason = 'Erro no processamento: ' + error.message;
        await this.verificationRepository.save(verification);
      }

      throw error;
    }
  }

  @Process('process-liveness')
  async processLiveness(job: Job<{ verificationId: string }>) {
    const { verificationId } = job.data;
    
    try {
      this.logger.log(`Processando liveness ${verificationId}`);

      const verification = await this.verificationRepository.findOne({
        where: { id: verificationId },
      });

      if (!verification) {
        throw new Error(`Verificação ${verificationId} não encontrada`);
      }

      // Simular análise de liveness
      const livenessAnalysis = await this.analyzeLiveness(verification);

      // Atualizar verificação
      verification.metadata = {
        ...verification.metadata,
        livenessAnalysis,
      };

      if (livenessAnalysis.isValid) {
        verification.status = VerificationStatus.UNDER_REVIEW;
        verification.confidenceScore = livenessAnalysis.confidenceScore;
      } else {
        verification.status = VerificationStatus.REJECTED;
        verification.rejectionReason = livenessAnalysis.rejectionReason;
      }

      await this.verificationRepository.save(verification);

      // Log de auditoria
      await this.auditService.log({
        userId: verification.userId,
        action: verification.status === VerificationStatus.UNDER_REVIEW 
          ? 'VERIFICATION_APPROVED' 
          : 'VERIFICATION_REJECTED' as any,
        description: `Liveness ${verification.status === VerificationStatus.UNDER_REVIEW ? 'aprovado' : 'rejeitado'}`,
        metadata: {
          verificationId: verification.id,
          confidenceScore: livenessAnalysis.confidenceScore,
          rejectionReason: livenessAnalysis.rejectionReason,
        },
      });

      this.logger.log(`Liveness ${verificationId} processado com sucesso`);

    } catch (error) {
      this.logger.error(`Erro ao processar liveness ${verificationId}:`, error);

      const verification = await this.verificationRepository.findOne({
        where: { id: verificationId },
      });

      if (verification) {
        verification.status = VerificationStatus.REJECTED;
        verification.rejectionReason = 'Erro no processamento: ' + error.message;
        await this.verificationRepository.save(verification);
      }

      throw error;
    }
  }

  private async analyzeSelfieQuality(verification: Verification): Promise<{
    isValid: boolean;
    confidenceScore: number;
    rejectionReason?: string;
  }> {
    // Simular delay de análise
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Simular análise de qualidade
    const qualityMetrics = {
      brightness: 0.85,
      contrast: 0.80,
      sharpness: 0.90,
      faceDetection: 0.95,
      faceSize: 0.88,
      faceAngle: 0.92,
      backgroundClarity: 0.75,
    };

    const confidenceScore = Object.values(qualityMetrics).reduce((a, b) => a + b, 0) / 7;

    // Critérios de aprovação
    const isValid = confidenceScore >= 0.80 && 
                   qualityMetrics.faceDetection >= 0.90 &&
                   qualityMetrics.faceSize >= 0.70 &&
                   qualityMetrics.brightness >= 0.60;

    let rejectionReason: string | undefined;
    
    if (!isValid) {
      if (confidenceScore < 0.80) {
        rejectionReason = 'Qualidade geral da selfie insuficiente';
      } else if (qualityMetrics.faceDetection < 0.90) {
        rejectionReason = 'Face não detectada adequadamente na selfie';
      } else if (qualityMetrics.faceSize < 0.70) {
        rejectionReason = 'Face muito pequena na imagem';
      } else if (qualityMetrics.brightness < 0.60) {
        rejectionReason = 'Imagem muito escura ou muito clara';
      }
    }

    return {
      isValid,
      confidenceScore,
      rejectionReason,
    };
  }

  private async analyzeLiveness(verification: Verification): Promise<{
    isValid: boolean;
    confidenceScore: number;
    rejectionReason?: string;
  }> {
    // Simular delay de análise
    await new Promise(resolve => setTimeout(resolve, 4000));

    // Simular análise de liveness
    const livenessMetrics = {
      eyeMovement: 0.85,
      headMovement: 0.90,
      faceConsistency: 0.92,
      motionDetection: 0.88,
      antiSpoofing: 0.95,
      temporalConsistency: 0.87,
    };

    const confidenceScore = Object.values(livenessMetrics).reduce((a, b) => a + b, 0) / 6;

    // Critérios de aprovação
    const isValid = confidenceScore >= 0.85 && 
                   livenessMetrics.antiSpoofing >= 0.90 &&
                   livenessMetrics.faceConsistency >= 0.85;

    let rejectionReason: string | undefined;
    
    if (!isValid) {
      if (confidenceScore < 0.85) {
        rejectionReason = 'Análise de liveness insuficiente';
      } else if (livenessMetrics.antiSpoofing < 0.90) {
        rejectionReason = 'Possível tentativa de spoofing detectada';
      } else if (livenessMetrics.faceConsistency < 0.85) {
        rejectionReason = 'Inconsistência na detecção de face entre frames';
      }
    }

    return {
      isValid,
      confidenceScore,
      rejectionReason,
    };
  }
}

