import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
  };
  const jwtService = { signAsync: jest.fn() };
  const configService = {
    getOrThrow: jest.fn((key: string) => {
      const values: Record<string, string> = {
        INITIAL_ADMIN_EMAIL: 'admin@bhm.test',
        INITIAL_ADMIN_PASSWORD: 'Admin@123456',
        JWT_SECRET: 'test-secret',
      };
      return values[key];
    }),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      prisma as never,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it('returns a token and safe user when credentials are valid', async () => {
    const passwordHash = await bcrypt.hash('Admin@123456', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'admin@bhm.test',
      fullName: 'Admin',
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    });
    prisma.user.update.mockResolvedValue({});
    jwtService.signAsync.mockResolvedValue('signed-token');

    const result = await service.login({
      email: 'ADMIN@BHM.TEST',
      password: 'Admin@123456',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.user).toEqual({
      id: 'user-1',
      email: 'admin@bhm.test',
      fullName: 'Admin',
      role: UserRole.ADMIN,
    });
  });

  it('rejects invalid credentials', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@bhm.test', password: 'Admin@123456' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
