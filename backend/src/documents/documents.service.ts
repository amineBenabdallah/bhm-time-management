import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { DocumentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { DocumentStorageService } from './document-storage.service';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
  ) {}

  listDocuments(filters: { period?: string; type?: DocumentType }) {
    return this.prisma.documentFile.findMany({
      where: {
        period: filters.period,
        type: filters.type,
      },
      orderBy: { uploadedAt: 'desc' },
      include: {
        uploadedBy: {
          select: { id: true, email: true, fullName: true, role: true },
        },
      },
    });
  }

  async uploadDocument(
    dto: UploadDocumentDto,
    file: Express.Multer.File,
    user: AuthenticatedUser,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier manquant.');
    }

    const stored = await this.storage.save(file, dto.period);

    return this.prisma.documentFile.create({
      data: {
        type: dto.type,
        period: dto.period,
        originalName: file.originalname,
        mimeType: file.mimetype || 'application/octet-stream',
        size: file.size,
        storageProvider: stored.storageProvider,
        storageKey: stored.storageKey,
        publicId: stored.publicId,
        storageMetadata: stored.metadata,
        uploadedById: user.id,
      },
      include: {
        uploadedBy: {
          select: { id: true, email: true, fullName: true, role: true },
        },
      },
    });
  }

  async downloadDocument(id: string) {
    const document = await this.prisma.documentFile.findUnique({ where: { id } });
    if (!document) {
      throw new NotFoundException('Document introuvable.');
    }

    const stream = await this.storage.createReadStream(document);

    return {
      document,
      file: new StreamableFile(stream, {
        type: document.mimeType,
        disposition: `attachment; filename="${encodeURIComponent(document.originalName)}"`,
      }),
    };
  }
}
