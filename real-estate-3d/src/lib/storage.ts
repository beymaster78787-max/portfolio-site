import crypto from "crypto";
import path from "path";
import fs from "fs/promises";

export interface StoredFileResult {
  url: string;
  mimeType: string;
  size: number;
}

const MIME_MAP: Record<string, { ext: string; maxBytes: number }> = {
  "image/jpeg": { ext: ".jpg", maxBytes: 5 * 1024 * 1024 },
  "image/png": { ext: ".png", maxBytes: 5 * 1024 * 1024 },
  "image/webp": { ext: ".webp", maxBytes: 5 * 1024 * 1024 },
  "application/pdf": { ext: ".pdf", maxBytes: 10 * 1024 * 1024 },
  "video/mp4": { ext: ".mp4", maxBytes: 15 * 1024 * 1024 },
  "video/webm": { ext: ".webm", maxBytes: 15 * 1024 * 1024 },
};

function verifyMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 8) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "application/pdf") {
    return buf.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (mime === "video/mp4") {
    return buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (mime === "video/webm") {
    return (
      buf[0] === 0x1a &&
      buf[1] === 0x45 &&
      buf[2] === 0xdf &&
      buf[3] === 0xa3
    );
  }
  return false;
}

/**
 * Storage adapter: saves to local ./public/uploads in development.
 * Can be swapped to Cloudflare R2 / AWS S3 when S3_ENDPOINT & S3_BUCKET_NAME are configured.
 */
export async function saveUploadedFile(file: File): Promise<StoredFileResult> {
  const rule = MIME_MAP[file.type];
  if (!rule) {
    throw new Error(
      "Unsupported file type. Allowed: JPEG, PNG, WebP, PDF, MP4, WebM."
    );
  }
  if (file.size > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    throw new Error(`File exceeds maximum ${mb} MB limit for ${file.type}.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyMagicBytes(buffer, file.type)) {
    throw new Error("File signature does not match declared MIME type.");
  }

  const safeName = `${crypto.randomUUID()}${rule.ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, safeName), buffer);

  return {
    url: `/uploads/${safeName}`,
    mimeType: file.type,
    size: file.size,
  };
}
