import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { join } from 'node:path';

export type StoredDocument = {
  storageKey: string;
  storageProvider: 'LOCAL' | 'CLOUDINARY';
  publicId?: string;
  metadata?: Record<string, string | number | boolean | null>;
};

@Injectable()
export class DocumentStorageService {
  private readonly storageRoot = join(process.cwd(), 'storage', 'documents');
  private readonly cloudinaryReady: boolean;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    this.cloudinaryReady = Boolean(cloudName && apiKey && apiSecret);
    if (this.cloudinaryReady) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
  }

  async save(file: Express.Multer.File, period: string): Promise<StoredDocument> {
    if (this.cloudinaryReady) {
      return this.saveToCloudinary(file, period);
    }

    return this.saveLocally(file, period);
  }

  async createReadStream(document: {
    storageKey: string;
    storageProvider: 'LOCAL' | 'CLOUDINARY';
    storageMetadata?: unknown;
  }) {
    if (document.storageProvider === 'CLOUDINARY') {
      return this.createCloudinaryReadStream(document);
    }

    return this.createLocalReadStream(document.storageKey);
  }

  private async saveLocally(
    file: Express.Multer.File,
    period: string,
  ): Promise<StoredDocument> {
    const safeName = this.safeFileName(file.originalname);
    const storageKey = join(period, `${randomUUID()}-${safeName}`);
    const absolutePath = this.absolutePath(storageKey);

    await mkdir(join(this.storageRoot, period), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return { storageKey, storageProvider: 'LOCAL' };
  }

  private async saveToCloudinary(
    file: Express.Multer.File,
    period: string,
  ): Promise<StoredDocument> {
    const safeName = this.safeFileName(file.originalname);
    const publicId = `bhm-time-management/${period}/${randomUUID()}-${safeName}`;
    const result = await this.uploadBuffer(file.buffer, publicId);

    return {
      storageKey: result.public_id,
      storageProvider: 'CLOUDINARY',
      publicId: result.public_id,
      metadata: {
        resourceType: result.resource_type,
        format: result.format ?? null,
        bytes: result.bytes,
        version: result.version,
      },
    };
  }

  private uploadBuffer(buffer: Buffer, publicId: string): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          public_id: publicId,
          resource_type: 'auto',
          type: 'authenticated',
          overwrite: false,
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error('Upload Cloudinary impossible.'));
            return;
          }

          resolve(result);
        },
      );

      Readable.from(buffer).pipe(upload);
    });
  }

  private async createLocalReadStream(storageKey: string) {
    const absolutePath = this.absolutePath(storageKey);

    try {
      await stat(absolutePath);
    } catch {
      throw new NotFoundException('Fichier introuvable dans le stockage.');
    }

    return createReadStream(absolutePath);
  }

  private async createCloudinaryReadStream(document: {
    storageKey: string;
    storageMetadata?: unknown;
  }) {
    const metadata = this.asMetadata(document.storageMetadata);
    const resourceType = String(metadata.resourceType ?? 'raw');
    const url = cloudinary.url(document.storageKey, {
      resource_type: resourceType,
      type: 'authenticated',
      sign_url: true,
      secure: true,
    });

    const response = await fetch(url);
    if (!response.ok || !response.body) {
      throw new NotFoundException('Fichier introuvable dans Cloudinary.');
    }

    return Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]);
  }

  private absolutePath(storageKey: string) {
    return join(this.storageRoot, storageKey);
  }

  private asMetadata(metadata: unknown): Record<string, unknown> {
    if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
      return metadata as Record<string, unknown>;
    }

    return {};
  }

  private safeFileName(fileName: string) {
    return fileName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120);
  }
}
