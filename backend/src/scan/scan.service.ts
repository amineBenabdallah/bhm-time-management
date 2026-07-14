import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentType, Prisma, ScanSessionStatus } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { AuthenticatedUser } from '../auth/auth.types';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScanSessionDto } from './dto/create-scan-session.dto';

@Injectable()
export class ScanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly configService: ConfigService,
  ) {}

  async createSession(dto: CreateScanSessionDto, user: AuthenticatedUser) {
    const token = randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 8);
    const session = await this.prisma.scanSession.create({
      data: {
        token,
        period: dto.period,
        expiresAt,
        createdById: user.id,
      },
      include: this.sessionInclude(),
    });

    return this.withQrCode(session);
  }

  async getSessionByToken(token: string) {
    const session = await this.prisma.scanSession.findUnique({
      where: { token },
      include: this.sessionInclude(),
    });

    if (!session) {
      throw new NotFoundException('Session de scan introuvable.');
    }

    return this.withQrCode(await this.refreshExpiredSession(session));
  }

  async uploadPhotos(token: string, files: Express.Multer.File[]) {
    if (!files?.length) {
      throw new BadRequestException('Aucune photo reçue.');
    }

    const session = await this.prisma.scanSession.findUnique({
      where: { token },
      include: { photos: true },
    });

    if (!session) {
      throw new NotFoundException('Session de scan introuvable.');
    }

    if (session.expiresAt < new Date()) {
      await this.prisma.scanSession.update({
        where: { id: session.id },
        data: { status: ScanSessionStatus.EXPIRED },
      });
      throw new BadRequestException('Session de scan expirée.');
    }

    if (session.status !== ScanSessionStatus.OPEN) {
      throw new BadRequestException('Session de scan déjà terminée.');
    }

    const storedFiles = await Promise.all(
      files.map(async (file) => ({
        file,
        stored: await this.storage.save(file, session.period),
      })),
    );

    const result = await this.prisma.$transaction(async (tx) => {
      let orderIndex = session.photos.length;

      for (const { file, stored } of storedFiles) {
        const document = await tx.documentFile.create({
          data: {
            type: DocumentType.TIME_SHEET_SCAN,
            period: session.period,
            originalName: file.originalname,
            mimeType: file.mimetype || 'image/jpeg',
            size: file.size,
            storageProvider: stored.storageProvider,
            storageKey: stored.storageKey,
            publicId: stored.publicId,
            storageMetadata: stored.metadata as Prisma.InputJsonValue,
            uploadedById: session.createdById,
          },
        });

        await tx.scanPhoto.create({
          data: {
            sessionId: session.id,
            documentFileId: document.id,
            orderIndex,
          },
        });
        orderIndex += 1;
      }

      return tx.scanSession.update({
        where: { id: session.id },
        data: {
          status: ScanSessionStatus.COMPLETED,
          completedAt: new Date(),
        },
        include: this.sessionInclude(),
      });
    });

    return result;
  }

  private async withQrCode<T extends { token: string }>(session: T) {
    const mobileUrl = this.mobileUrl(session.token);
    return {
      ...session,
      mobileUrl,
      qrCodeDataUrl: await QRCode.toDataURL(mobileUrl, {
        margin: 1,
        width: 320,
      }),
    };
  }

  private mobileUrl(token: string) {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:4200';
    return `${frontendUrl.replace(/\/$/, '')}/?scanToken=${token}`;
  }

  private async refreshExpiredSession<T extends { id: string; expiresAt: Date; status: ScanSessionStatus }>(
    session: T,
  ) {
    if (session.status === ScanSessionStatus.OPEN && session.expiresAt < new Date()) {
      return this.prisma.scanSession.update({
        where: { id: session.id },
        data: { status: ScanSessionStatus.EXPIRED },
        include: this.sessionInclude(),
      });
    }

    return session;
  }

  private sessionInclude() {
    return {
      photos: {
        orderBy: { orderIndex: 'asc' as const },
        include: {
          documentFile: true,
        },
      },
      createdBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
    };
  }
}
