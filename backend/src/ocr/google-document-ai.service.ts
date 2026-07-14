import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentProcessorServiceClient } from '@google-cloud/documentai';

export type DocumentAiResult = {
  processorName: string;
  text: string;
  document: Record<string, unknown>;
};

@Injectable()
export class GoogleDocumentAiService {
  private readonly projectId?: string;
  private readonly location?: string;
  private readonly processorId?: string;
  private readonly client?: DocumentProcessorServiceClient;

  constructor(private readonly configService: ConfigService) {
    this.projectId = this.configService.get<string>('GOOGLE_CLOUD_PROJECT_ID');
    this.location = this.configService.get<string>('GOOGLE_CLOUD_LOCATION');
    this.processorId = this.configService.get<string>('GOOGLE_DOCUMENT_AI_PROCESSOR_ID');

    if (this.isConfigured()) {
      this.client = new DocumentProcessorServiceClient();
    }
  }

  isConfigured() {
    return Boolean(this.projectId && this.location && this.processorId);
  }

  processorName() {
    if (!this.projectId || !this.location || !this.processorId) {
      return null;
    }

    return `projects/${this.projectId}/locations/${this.location}/processors/${this.processorId}`;
  }

  async processDocument(buffer: Buffer, mimeType: string): Promise<DocumentAiResult> {
    const processorName = this.processorName();
    if (!this.client || !processorName) {
      throw new Error('Google Document AI non configuré.');
    }

    const [result] = await this.client.processDocument({
      name: processorName,
      rawDocument: {
        content: buffer.toString('base64'),
        mimeType,
      },
    });

    const document = this.asPlainObject(result.document);

    return {
      processorName,
      text: typeof document.text === 'string' ? document.text : '',
      document,
    };
  }

  private asPlainObject(value: unknown): Record<string, unknown> {
    return JSON.parse(JSON.stringify(value ?? {})) as Record<string, unknown>;
  }
}
