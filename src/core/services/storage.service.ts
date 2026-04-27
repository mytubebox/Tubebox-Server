import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env.js';

export class StorageService {
  private s3: S3Client;

  constructor() {
    this.s3 = new S3Client({
      region: env.B2_REGION,
      endpoint: env.B2_ENDPOINT,
      credentials: {
        accessKeyId: env.B2_ACCESS_KEY_ID,
        secretAccessKey: env.B2_SECRET_ACCESS_KEY,
      },
    });
  }

  /**
   * Generates a presigned URL for uploading a file to S3
   * @param key - The S3 key (path/filename)
   * @param contentType - MIME type of the file
   * @param expiresIn - URL expiration time in seconds (default 3600)
   */
  async getUploadUrl(key: string, contentType: string, expiresIn = 3600): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: env.B2_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });

    return getSignedUrl(this.s3, command, { expiresIn });
  }

  /**
   * Generates a presigned URL for downloading/viewing a file from S3
   * @param key - The S3 key
   * @param expiresIn - URL expiration time in seconds (default 3600)
   */
  async getDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: env.B2_BUCKET_NAME,
      Key: key,
    });

    return getSignedUrl(this.s3, command, { expiresIn });
  }

  /**
   * Deletes a file from S3
   * @param key - The S3 key to delete
   */
  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: env.B2_BUCKET_NAME,
      Key: key,
    });

    await this.s3.send(command);
  }

  /**
   * Get public URL for a key
   */
  getPublicUrl(key: string): string {
    return `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/${key}`;
  }
}
