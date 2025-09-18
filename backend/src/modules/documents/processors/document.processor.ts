import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bull';

import { Document, DocumentStatus } from '../entities/document.entity';
import { AuditService } from '../../audit/audit.service';

@Processor('document-processing')
export class DocumentProcessor {
  private readonly logger = new Logger(DocumentProcessor.name);

  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    private auditService: AuditService,
  ) {}

  @Process('process-document')
  async processDocument(job: Job<{ documentId: string }>) {
    const { documentId } = job.data;
    
    try {
      this.logger.log(`Processando documento ${documentId}`);

      // Buscar documento
      const document = await this.documentsRepository.findOne({
        where: { id: documentId },
      });

      if (!document) {
        throw new Error(`Documento ${documentId} não encontrado`);
      }

      // Atualizar status para processando
      document.status = DocumentStatus.PROCESSING;
      await this.documentsRepository.save(document);

      // Simular processamento OCR
      await this.performOCR(document);

      // Simular validação do documento
      const validationResult = await this.validateDocument(document);

      // Atualizar documento com resultados
      document.status = validationResult.isValid 
        ? DocumentStatus.VERIFIED 
        : DocumentStatus.REJECTED;
      
      document.ocrResults = validationResult.ocrResults;
      document.validationResults = validationResult.validationResults;
      document.confidenceScore = validationResult.confidenceScore;
      document.rejectionReason = validationResult.rejectionReason;

      await this.documentsRepository.save(document);

      // Log de auditoria
      await this.auditService.log({
        userId: document.userId,
        action: validationResult.isValid ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_REJECTED' as any,
        description: `Documento ${document.type} (${document.side}) ${validationResult.isValid ? 'verificado' : 'rejeitado'}`,
        metadata: {
          documentId: document.id,
          confidenceScore: validationResult.confidenceScore,
          rejectionReason: validationResult.rejectionReason,
        },
      });

      this.logger.log(`Documento ${documentId} processado com sucesso`);

    } catch (error) {
      this.logger.error(`Erro ao processar documento ${documentId}:`, error);

      // Marcar documento como rejeitado em caso de erro
      const document = await this.documentsRepository.findOne({
        where: { id: documentId },
      });

      if (document) {
        document.status = DocumentStatus.REJECTED;
        document.rejectionReason = 'Erro no processamento: ' + error.message;
        await this.documentsRepository.save(document);
      }

      throw error;
    }
  }

  private async performOCR(document: Document): Promise<void> {
    // Simular delay de OCR
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simular dados extraídos por OCR
    const mockOCRData = {
      extractedText: 'DOCUMENTO DE IDENTIDADE\nNOME: JOÃO SILVA SANTOS\nCPF: 123.456.789-00\nRG: 12.345.678-9',
      confidence: 0.95,
      fields: {
        name: 'JOÃO SILVA SANTOS',
        cpf: '12345678900',
        rg: '123456789',
        birthDate: '1990-01-01',
      },
    };

    document.extractedData = mockOCRData;
  }

  private async validateDocument(document: Document): Promise<{
    isValid: boolean;
    confidenceScore: number;
    ocrResults: any;
    validationResults: any;
    rejectionReason?: string;
  }> {
    // Simular validações
    const validationResults = {
      ocrQuality: 0.95,
      documentAuthenticity: 0.88,
      dataConsistency: 0.92,
      imageQuality: 0.90,
    };

    const confidenceScore = Object.values(validationResults).reduce((a, b) => a + b, 0) / 4;

    // Critérios de aprovação
    const isValid = confidenceScore >= 0.75 && 
                   validationResults.ocrQuality >= 0.80 &&
                   validationResults.documentAuthenticity >= 0.70;

    let rejectionReason: string | undefined;
    
    if (!isValid) {
      if (confidenceScore < 0.75) {
        rejectionReason = 'Qualidade geral do documento insuficiente';
      } else if (validationResults.ocrQuality < 0.80) {
        rejectionReason = 'Qualidade do OCR insuficiente - documento ilegível';
      } else if (validationResults.documentAuthenticity < 0.70) {
        rejectionReason = 'Autenticidade do documento questionável';
      }
    }

    return {
      isValid,
      confidenceScore,
      ocrResults: document.extractedData,
      validationResults,
      rejectionReason,
    };
  }
}

