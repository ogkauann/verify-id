import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Exclude } from 'class-transformer';

import { User } from './entities/user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

export class SanitizedUser {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  birthDate: Date;
  cpf: string;
  address: string;
  status: string;
  role: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  whatsappGroupId: string;
  lastLoginAt: Date;
  createdAt: Date;
  updatedAt: Date;

  @Exclude()
  password: never;
  @Exclude()
  deviceFingerprint: never;
  @Exclude()
  lastLoginIp: never;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { phone } });
  }

  async updateProfile(id: string, updateProfileDto: UpdateProfileDto): Promise<User> {
    const user = await this.findById(id);
    
    Object.assign(user, updateProfileDto);
    
    return this.usersRepository.save(user);
  }

  async updateVerificationStatus(
    id: string,
    emailVerified?: boolean,
    phoneVerified?: boolean,
  ): Promise<User> {
    const user = await this.findById(id);
    
    if (emailVerified !== undefined) {
      user.emailVerified = emailVerified;
    }
    
    if (phoneVerified !== undefined) {
      user.phoneVerified = phoneVerified;
    }
    
    return this.usersRepository.save(user);
  }

  async updateWhatsappGroup(id: string, whatsappGroupId: string): Promise<User> {
    const user = await this.findById(id);
    user.whatsappGroupId = whatsappGroupId;
    return this.usersRepository.save(user);
  }

  sanitizeUser(user: User): SanitizedUser {
    const { password, deviceFingerprint, lastLoginIp, ...sanitized } = user;
    return sanitized as unknown as SanitizedUser;
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async updateStatus(id: string, status: string): Promise<User> {
    const user = await this.findById(id);
    user.status = status as any;
    return this.usersRepository.save(user);
  }
}

