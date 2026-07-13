import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type StoredDocument = {
  storageKey: string;
  storageProvider: 'LOCAL';
};

@Injectable()
export class DocumentStorageService {
  private readonly storageRoot = join(process.cwd(), 'storage', 'documents');

  async save(file: Express.Multer.File, period: string): Promise<StoredDocument> {
    const safeName = this.safeFileName(file.originalname);
    const storageKey = join(period, `${randomUUID()}-${safeName}`);
    const absolutePath = this.absolutePath(storageKey);

    await mkdir(join(this.storageRoot, period), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return { storageKey, storageProvider: 'LOCAL' };
  }

  async createReadStream(storageKey: string) {
    const absolutePath = this.absolutePath(storageKey);

    try {
      await stat(absolutePath);
    } catch {
      throw new NotFoundException('Fichier introuvable dans le stockage.');
    }

    return createReadStream(absolutePath);
  }

  private absolutePath(storageKey: string) {
    return join(this.storageRoot, storageKey);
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
