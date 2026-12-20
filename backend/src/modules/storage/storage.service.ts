import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private s3Client!: S3Client;
  private bucketName!: string;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const endpoint = this.configService.get<string>('S3_ENDPOINT') || 'http://localhost:9010';
    const accessKeyId = this.configService.get<string>('S3_ACCESS_KEY') || 'minio_cultura_admin';
    const secretAccessKey =
      this.configService.get<string>('S3_SECRET_KEY') || 'MinioAdminCultura2026_SecurePass!';
    const region = this.configService.get<string>('S3_REGION') || 'us-east-1';
    this.bucketName =
      this.configService.get<string>('S3_BUCKET_NAME') || 'cultura-activos-multimedia';

    this.s3Client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true,
    });

    await this.ensureBucketExists();
  }

  private async ensureBucketExists() {
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: this.bucketName }));
      this.logger.log(`✅ Bucket '${this.bucketName}' verificado y disponible en MinIO.`);
    } catch {
      try {
        await this.s3Client.send(new CreateBucketCommand({ Bucket: this.bucketName }));
        this.logger.log(`🪣 Bucket '${this.bucketName}' creado exitosamente en MinIO.`);
      } catch (err) {
        this.logger.warn(
          `Aviso al verificar/crear bucket MinIO: ${(err as Error).message}`,
        );
      }
    }
  }

  /**
   * Sube un buffer de archivo a MinIO y retorna la clave de almacenamiento y la URL
   */
  async uploadBuffer(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string = 'general',
  ): Promise<{ key: string; url: string }> {
    const cleanOriginalName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}-${randomUUID().substring(0, 8)}-${cleanOriginalName}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    const endpoint = this.configService.get<string>('S3_ENDPOINT') || 'http://localhost:9010';
    const url = `${endpoint}/${this.bucketName}/${key}`;

    return { key, url };
  }
}
