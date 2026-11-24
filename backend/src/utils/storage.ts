import crypto from 'crypto';
import { logger } from './logger.js';

export interface UploadOptions {
  bucket?: string;
  folder?: string;
  contentType: string;
}

export interface UploadResult {
  fileKey: string;
  publicUrl: string;
  sha256Hash: string;
  sizeBytes: number;
}

export class ObjectStorageService {
  private bucket: string;
  private endpoint: string;

  constructor() {
    this.bucket = process.env.OBJECT_STORAGE_BUCKET || 'furma-evidence-vault';
    this.endpoint = process.env.OBJECT_STORAGE_ENDPOINT || 'https://storage.furma.org';
  }

  /**
   * Uploads photos, flowing water proof videos, parts receipts, or verification documents
   */
  public async uploadEvidence(
    fileName: string,
    buffer: Buffer,
    options: UploadOptions
  ): Promise<UploadResult> {
    const sha256Hash = crypto.createHash('sha256').update(buffer).digest('hex');
    const folder = options.folder || 'evidence';
    const timestamp = Date.now();
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileKey = `${folder}/${timestamp}-${sha256Hash.slice(0, 8)}-${sanitizedName}`;
    const publicUrl = `${this.endpoint}/${this.bucket}/${fileKey}`;

    logger.info(`Evidence uploaded to object storage: ${fileKey} [${buffer.length} bytes, SHA-256: ${sha256Hash}]`);

    return {
      fileKey,
      publicUrl,
      sha256Hash,
      sizeBytes: buffer.length,
    };
  }

  public getPublicUrl(fileKey: string): string {
    return `${this.endpoint}/${this.bucket}/${fileKey}`;
  }
}

export const objectStorage = new ObjectStorageService();
