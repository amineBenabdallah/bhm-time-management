import {
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser, JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.ensureInitialAdmin();
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user?.isActive) {
      throw new UnauthorizedException('Email ou mot de passe incorrect.');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Email ou mot de passe incorrect.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const safeUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    return {
      accessToken: await this.signToken(safeUser),
      user: safeUser,
    };
  }

  async ensureInitialAdmin() {
    const email = this.configService
      .getOrThrow<string>('INITIAL_ADMIN_EMAIL')
      .trim()
      .toLowerCase();
    const password = this.configService.getOrThrow<string>(
      'INITIAL_ADMIN_PASSWORD',
    );

    const existingAdmin = await this.prisma.user.findUnique({ where: { email } });
    if (existingAdmin) {
      return;
    }

    await this.prisma.user.create({
      data: {
        email,
        fullName: 'Administrateur BHM',
        passwordHash: await bcrypt.hash(password, 12),
        role: UserRole.ADMIN,
      },
    });
  }

  private async signToken(user: AuthenticatedUser) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.signAsync(payload);
  }
}
