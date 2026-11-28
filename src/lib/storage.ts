import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};
export const ALLOWED_TYPES = Object.keys(EXT);
export const MAX_BYTES = 6 * 1024 * 1024;

let s3: S3Client | null = null;

/** Stores to any S3-compatible bucket (R2/S3/Spaces) or, in dev, to /public/uploads. */
export async function storeImage(tenantSlug: string, file: File) {
  const key = `${tenantSlug}/${new Date().getFullYear()}/${randomUUID()}.${EXT[file.type]}`;
  const body = Buffer.from(await file.arrayBuffer());

  if (process.env.S3_BUCKET) {
    s3 ??= new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    });
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: file.type,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `${process.env.S3_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  }

  const dest = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, body);
  return `/uploads/${key}`;
}
