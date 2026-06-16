import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import { randomUUID } from "crypto";

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async list(tenantId: string) {
    return this.prisma.document.findMany({
      where: { tenantId },
      include: { uploadedBy: true, versions: { orderBy: { version: "desc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async upload(
    tenantId: string,
    userId: string,
    data: {
      title: string;
      category?: string;
      contentBase64?: string;
      mimeType?: string;
      expiresAt?: string;
    },
  ) {
    const storageKey = `tenants/${tenantId}/docs/${randomUUID()}`;
    const sizeBytes = data.contentBase64
      ? Buffer.byteLength(data.contentBase64, "base64")
      : 0;

    if (data.contentBase64) {
      await this.storage.put(
        storageKey,
        Buffer.from(data.contentBase64, "base64"),
        data.mimeType ?? "application/octet-stream",
      );
    }

    const doc = await this.prisma.document.create({
      data: {
        tenantId,
        title: data.title,
        category: data.category,
        storageKey,
        mimeType: data.mimeType ?? "application/octet-stream",
        sizeBytes,
        uploadedById: userId,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        versions: {
          create: {
            version: 1,
            storageKey,
            uploadedById: userId,
          },
        },
      },
      include: { versions: true },
    });
    return doc;
  }

  async addVersion(
    tenantId: string,
    userId: string,
    documentId: string,
    data: { contentBase64?: string; signatureData?: string },
  ) {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, tenantId },
    });
    if (!doc) throw new NotFoundException("Document not found");

    const version = doc.currentVersion + 1;
    const storageKey = `tenants/${tenantId}/docs/${randomUUID()}`;

    await this.prisma.documentVersion.create({
      data: {
        documentId: doc.id,
        version,
        storageKey,
        uploadedById: userId,
        signatureData: data.signatureData,
      },
    });

    return this.prisma.document.update({
      where: { id: doc.id },
      data: {
        currentVersion: version,
        storageKey,
        sizeBytes: data.contentBase64
          ? Buffer.byteLength(data.contentBase64, "utf8")
          : doc.sizeBytes,
      },
      include: { versions: { orderBy: { version: "desc" } } },
    });
  }

  async expiryAlerts(tenantId: string) {
    const in30 = new Date();
    in30.setDate(in30.getDate() + 30);
    return this.prisma.document.findMany({
      where: {
        tenantId,
        status: "ACTIVE",
        expiresAt: { lte: in30, not: null },
      },
      orderBy: { expiresAt: "asc" },
    });
  }

  async markExpired(tenantId: string) {
    const now = new Date();
    const result = await this.prisma.document.updateMany({
      where: { tenantId, expiresAt: { lt: now }, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });
    return { updated: result.count };
  }
}
