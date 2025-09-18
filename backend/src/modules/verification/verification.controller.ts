import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';

import { VerificationService } from './verification.service';
import { SubmitSelfieDto } from './dto/submit-selfie.dto';
import { SubmitLivenessDto } from './dto/submit-liveness.dto';
import { StartVerificationDto } from './dto/start-verification.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Verificação')
@Controller('verification')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('start')
  @ApiOperation({ summary: 'Iniciar processo de verificação' })
  @ApiResponse({ status: 201, description: 'Verificação iniciada com sucesso' })
  @ApiResponse({ status: 409, description: 'Verificação já em andamento' })
  async startVerification(@Request() req, @Body() startDto: StartVerificationDto) {
    return this.verificationService.startVerification(req.user.id, startDto.type);
  }

  @Post('selfie')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Enviar selfie para verificação' })
  @ApiResponse({ status: 200, description: 'Selfie enviada com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  async submitSelfie(
    @Request() req,
    @Body() submitSelfieDto: SubmitSelfieDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const ipAddress = req.ip;
    return this.verificationService.submitSelfie(req.user.id, submitSelfieDto, file, ipAddress);
  }

  @Post('liveness')
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Enviar frames de liveness' })
  @ApiResponse({ status: 200, description: 'Liveness enviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  async submitLiveness(
    @Request() req,
    @Body() submitLivenessDto: SubmitLivenessDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const ipAddress = req.ip;
    return this.verificationService.submitLiveness(req.user.id, submitLivenessDto, files, ipAddress);
  }

  @Get('status/:id')
  @ApiOperation({ summary: 'Obter status da verificação' })
  @ApiResponse({ status: 200, description: 'Status obtido com sucesso' })
  @ApiResponse({ status: 404, description: 'Verificação não encontrada' })
  async getVerificationStatus(
    @Request() req,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.verificationService.getVerificationStatus(req.user.id, id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar verificações do usuário' })
  @ApiResponse({ status: 200, description: 'Verificações listadas com sucesso' })
  async getUserVerifications(@Request() req) {
    return this.verificationService.getUserVerifications(req.user.id);
  }

  @Get('can-start-complete')
  @ApiOperation({ summary: 'Verificar se pode iniciar verificação completa' })
  @ApiResponse({ status: 200, description: 'Status verificado com sucesso' })
  async canStartCompleteVerification(@Request() req) {
    const canStart = await this.verificationService.canStartCompleteVerification(req.user.id);
    return { canStart };
  }
}

