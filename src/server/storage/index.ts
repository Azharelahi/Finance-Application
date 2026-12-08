import { randomBytes } from "crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "fs";
import { join, resolve } from "path";

const STORAGE_ROOT = resolve(process.env.RECEIPT_STORAGE_PATH ?? "./data/receipts");

if (!existsSync(STORAGE_ROOT)) {
  mkdirSync(STORAGE_ROOT, { recursive: true });
}

function sanitizeKey(key: string): string {
  const normalized = key.replace(/[^a-zA-Z0-9._-]/g, "");
  if (normalized !== key || normalized.length === 0 || normalized.includes("..")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

export function generateStorageKey(originalName: string): string {
  const ext = originalName.split(".").pop()?.toLowerCase() ?? "bin";
  const random = randomBytes(16).toString("hex");
  return `${random}.${ext}`;
}

export async function storeFile(key: string, data: Buffer, contentType: string): Promise<void> {
  const safeKey = sanitizeKey(key);
  const filePath = join(STORAGE_ROOT, safeKey);
  writeFileSync(filePath, data);
}

export async function getFile(key: string): Promise<{ data: Buffer; contentType: string } | null> {
  const safeKey = sanitizeKey(key);
  const filePath = join(STORAGE_ROOT, safeKey);
  if (!existsSync(filePath)) return null;
  const data = readFileSync(filePath);
  const contentType = getContentTypeFromExtension(safeKey);
  return { data, contentType };
}

export async function deleteFile(key: string): Promise<void> {
  const safeKey = sanitizeKey(key);
  const filePath = join(STORAGE_ROOT, safeKey);
  if (existsSync(filePath)) unlinkSync(filePath);
}

function getContentTypeFromExtension(key: string): string {
  const ext = key.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function validateFile(file: { size: number; type: string }): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File size exceeds 5 MB limit" };
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { valid: false, error: "File type not allowed. Use JPEG, PNG, GIF, WebP, or PDF" };
  }
  return { valid: true };
}

export async function inspectFileSignature(buffer: Buffer): Promise<{ valid: boolean; detectedType?: string; error?: string }> {
  if (buffer.length < 12) return { valid: false, error: "File too small to inspect" };

  const signatures: Record<string, number[]> = {
    "image/jpeg": [0xff, 0xd8, 0xff],
    "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    "image/gif": [0x47, 0x49, 0x46, 0x38],
    "image/webp": [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50],
    "application/pdf": [0x25, 0x50, 0x44, 0x46],
  };

  for (const [mime, sig] of Object.entries(signatures)) {
    if (sig.every((byte, i) => buffer[i] === byte)) {
      return { valid: true, detectedType: mime };
    }
  }

  return { valid: false, error: "File signature does not match allowed types" };
}