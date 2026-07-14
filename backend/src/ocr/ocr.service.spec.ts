import { DocumentType, OcrJobStatus, StorageProvider } from '@prisma/client';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { GoogleDocumentAiService } from './google-document-ai.service';
import { OcrService } from './ocr.service';

describe('OcrService', () => {
  it('creates a failed job when Google Document AI is not configured', async () => {
    const document = {
      id: 'document-id',
      type: DocumentType.TIME_SHEET_SCAN,
      period: '2026-07',
      originalName: 'scan.jpg',
      mimeType: 'image/jpeg',
      size: 12,
      storageProvider: StorageProvider.LOCAL,
      storageKey: 'scan.jpg',
      publicId: null,
      storageMetadata: null,
      uploadedById: 'user-id',
      uploadedAt: new Date(),
    };
    const failedJob = {
      id: 'job-id',
      status: OcrJobStatus.FAILED,
      errorMessage: 'Google Document AI non configuré.',
    };
    const prisma = {
      documentFile: {
        findUnique: jest.fn().mockResolvedValue(document),
      },
      ocrJob: {
        create: jest.fn().mockResolvedValue({ id: 'job-id' }),
        update: jest.fn().mockResolvedValue(failedJob),
      },
    } as unknown as PrismaService;
    const storage = {} as DocumentStorageService;
    const documentAi = {
      isConfigured: jest.fn().mockReturnValue(false),
    } as unknown as GoogleDocumentAiService;
    const service = new OcrService(prisma, storage, documentAi);

    await expect(
      service.createJob(
        { documentFileId: 'document-id' },
        {
          id: 'user-id',
          email: 'rh@bhm.local',
          fullName: 'RH BHM',
          role: 'RESPONSABLE_RH',
        },
      ),
    ).resolves.toEqual(failedJob);

    expect(prisma.ocrJob.create).toHaveBeenCalledWith({
      data: {
        documentFileId: 'document-id',
        createdById: 'user-id',
        status: OcrJobStatus.PENDING,
      },
    });
    expect(prisma.ocrJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'job-id' },
        data: expect.objectContaining({
          status: OcrJobStatus.FAILED,
          errorMessage: expect.stringContaining('Google Document AI non configuré'),
        }),
      }),
    );
  });
});
