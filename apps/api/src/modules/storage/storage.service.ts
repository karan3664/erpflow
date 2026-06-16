import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as fs from "fs";
import * as path from "path";
import {
  S3Client,
  PutObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";

export type StoragePutResult = {
  storageKey: string;
  driver: "local" | "r2";
  url?: string;
};

@Injectable()
export class StorageService {
  private readonly driver: "local" | "r2";
  private readonly uploadDir: string;
  private readonly s3: S3Client | null;
  private readonly bucket: string | null;
  private readonly publicBaseUrl: string | null;

  constructor(private readonly config: ConfigService) {
    this.driver =
      this.config.get<string>("STORAGE_DRIVER") === "r2" ? "r2" : "local";
    this.uploadDir =
      this.config.get<string>("UPLOAD_DIR") ??
      path.join(process.cwd(), "uploads");

    const endpoint = this.config.get<string>("R2_ENDPOINT");
    const accessKey = this.config.get<string>("R2_ACCESS_KEY_ID");
    const secretKey = this.config.get<string>("R2_SECRET_ACCESS_KEY");
    this.bucket = this.config.get<string>("R2_BUCKET") ?? null;
    this.publicBaseUrl = this.config.get<string>("R2_PUBLIC_URL") ?? null;

    if (
      this.driver === "r2" &&
      endpoint &&
      accessKey &&
      secretKey &&
      this.bucket
    ) {
      this.s3 = new S3Client({
        region: "auto",
        endpoint,
        credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
      });
    } else {
      this.s3 = null;
    }

    if (this.driver === "local") {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  getStatus() {
    return {
      driver: this.driver,
      configured: this.driver === "local" || !!this.s3,
      bucket: this.bucket,
      uploadDir: this.driver === "local" ? this.uploadDir : undefined,
    };
  }

  async put(
    storageKey: string,
    content: Buffer,
    mimeType = "application/octet-stream",
  ): Promise<StoragePutResult> {
    if (this.driver === "r2" && this.s3 && this.bucket) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
          Body: content,
          ContentType: mimeType,
        }),
      );
      return {
        storageKey,
        driver: "r2",
        url: this.publicBaseUrl
          ? `${this.publicBaseUrl.replace(/\/$/, "")}/${storageKey}`
          : undefined,
      };
    }

    const filePath = path.join(this.uploadDir, storageKey);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
    return { storageKey, driver: "local" };
  }

  async verifyConnection() {
    if (this.driver === "local") {
      return { ok: true, driver: "local" as const };
    }
    if (!this.s3 || !this.bucket) {
      return { ok: false, driver: "r2" as const, error: "R2 not configured" };
    }
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      return { ok: true, driver: "r2" as const, bucket: this.bucket };
    } catch (e) {
      return {
        ok: false,
        driver: "r2" as const,
        error: e instanceof Error ? e.message : "R2 check failed",
      };
    }
  }
}
