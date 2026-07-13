import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { tmpdir } from 'node:os';
import { DocumentStorageService } from './document-storage.service';

describe('DocumentStorageService', () => {
  let cwd: string;
  let originalCwd: string;

  beforeEach(async () => {
    originalCwd = process.cwd();
    cwd = await mkdtemp(join(tmpdir(), 'bhm-docs-'));
    process.chdir(cwd);
  });

  afterEach(async () => {
    process.chdir(originalCwd);
    await rm(cwd, { recursive: true, force: true });
  });

  it('stores a file privately on local disk', async () => {
    const service = new DocumentStorageService({
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService);
    const stored = await service.save(
      {
        originalname: 'Feuille horaire juillet.pdf',
        buffer: Buffer.from('document-content'),
      } as Express.Multer.File,
      '2026-07',
    );

    expect(stored.storageProvider).toBe('LOCAL');
    const content = await readFile(join(cwd, 'storage', 'documents', stored.storageKey), 'utf8');
    expect(content).toBe('document-content');
  });
});
