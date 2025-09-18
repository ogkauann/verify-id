import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';

import { User, UserStatus } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/entities/audit-log.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private usersService: UsersService,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async register(registerDto: RegisterDto, ipAddress?: string, userAgent?: string) {
    const { email, password, phone, fullName } = registerDto;

    // Verificar se usuário já existe
    const existingUserByEmail = await this.usersService.findByEmail(email);
    const existingUserByPhone = await this.usersService.findByPhone(phone);

    if (existingUserByEmail) {
      throw new ConflictException('Email já está em uso');
    }
    
    if (existingUserByPhone) {
      throw new ConflictException('Telefone já está em uso');
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, 12);

    // Criar usuário usando o repositório diretamente
    const user = this.usersRepository.create({
      email,
      password: hashedPassword,
      phone,
      fullName,
      status: UserStatus.ACTIVE,
    });

    const savedUser = await this.usersRepository.save(user);

    // Log de auditoria
    await this.auditService.log({
      userId: savedUser.id,
      action: AuditAction.USER_CREATED,
      description: 'Usuário criado com sucesso',
      ipAddress,
      userAgent,
    });

    // Gerar token JWT
    const token = this.generateToken(savedUser);

    return {
      user: this.usersService.sanitizeUser(savedUser),
      token,
    };
  }

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    const { email, password } = loginDto;

    // Buscar usuário
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      await this.auditService.log({
        action: AuditAction.LOGIN_FAILED,
        description: `Tentativa de login com email inexistente: ${email}`,
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // Verificar status do usuário
    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Usuário suspenso');
    }

    if (user.status === UserStatus.INACTIVE) {
      throw new UnauthorizedException('Usuário inativo');
    }

    // Verificar senha
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      await this.auditService.log({
        userId: user.id,
        action: AuditAction.LOGIN_FAILED,
        description: 'Senha incorreta',
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // Atualizar último login
    await this.usersRepository.update(user.id, {
      lastLoginAt: new Date(),
      lastLoginIp: ipAddress,
    });

    // Log de auditoria
    await this.auditService.log({
      userId: user.id,
      action: AuditAction.LOGIN_SUCCESS,
      description: 'Login realizado com sucesso',
      ipAddress,
      userAgent,
    });

    // Gerar token JWT
    const token = this.generateToken(user);

    return {
      user: this.usersService.sanitizeUser(user),
      token,
    };
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (user && await bcrypt.compare(password, user.password)) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  private generateToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.sign(payload);
  }

  async verifyToken(token: string): Promise<JwtPayload> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('Token inválido');
    }
  }
}
