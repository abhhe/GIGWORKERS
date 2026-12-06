import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { AppError } from '../middleware/errorHandler';

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const PRIVATE_DOCS_DIR = path.resolve(__dirname, '../../private_uploads');
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_MEDIA_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB for images/videos

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
]);
const ALLOWED_DOC_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(PRIVATE_DOCS_DIR)) {
  fs.mkdirSync(PRIVATE_DOCS_DIR, { recursive: true });
}

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, 'Only JPEG, PNG, and WEBP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export function detectImageFormatByMagicBytes(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export function saveValidatedImage(file: Express.Multer.File): string {
  const detectedExt = detectImageFormatByMagicBytes(file.buffer);
  if (!detectedExt) {
    throw new AppError(400, 'File content does not match a valid JPEG, PNG, or WEBP image');
  }

  const filename = `${crypto.randomUUID()}.${detectedExt}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(targetPath, file.buffer);
  return `/uploads/${filename}`;
}

export function deleteUploadedImageByUrl(imageUrl: string | null | undefined): void {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const safeFilename = path.basename(imageUrl);
  const fullPath = path.join(UPLOADS_DIR, safeFilename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Best-effort cleanup
    }
  }
}

export const privateDocUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOC_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, 'Only JPEG, PNG, WEBP, or PDF verification documents are allowed'));
      return;
    }
    cb(null, true);
  },
});

export function savePrivateVerificationDoc(file: Express.Multer.File): string {
  const imageExt = detectImageFormatByMagicBytes(file.buffer);
  const isPdf = file.buffer.length >= 5 && file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';

  const ext = imageExt || (isPdf ? 'pdf' : null);
  if (!ext) {
    throw new AppError(400, 'Document content does not match a valid image or PDF');
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(PRIVATE_DOCS_DIR, filename), file.buffer);
  return filename;
}

export const projectMediaUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MEDIA_SIZE_BYTES,
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MEDIA_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, 'Only JPEG, PNG, WEBP images or MP4, WEBM videos are allowed'));
      return;
    }
    cb(null, true);
  },
});

export function saveValidatedProjectMedia(file: Express.Multer.File): {
  url: string;
  mediaType: 'IMAGE' | 'VIDEO';
} {
  const imageExt = detectImageFormatByMagicBytes(file.buffer);
  if (imageExt) {
    const filename = `${crypto.randomUUID()}.${imageExt}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), file.buffer);
    return { url: `/uploads/${filename}`, mediaType: 'IMAGE' };
  }

  // MP4: "ftyp" at offset 4
  const isMp4 =
    file.buffer.length >= 12 && file.buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  // WebM: 1A 45 DF A3
  const isWebm =
    file.buffer.length >= 4 &&
    file.buffer[0] === 0x1a &&
    file.buffer[1] === 0x45 &&
    file.buffer[2] === 0xdf &&
    file.buffer[3] === 0xa3;

  if (isMp4 || isWebm) {
    const ext = isMp4 ? 'mp4' : 'webm';
    const filename = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), file.buffer);
    return { url: `/uploads/${filename}`, mediaType: 'VIDEO' };
  }

  throw new AppError(400, 'File content does not match a valid image or MP4/WebM video');
}

export function resolvePrivateDocPath(storedFilename: string): string | null {
  const safeName = path.basename(storedFilename);
  const fullPath = path.join(PRIVATE_DOCS_DIR, safeName);
  return fs.existsSync(fullPath) ? fullPath : null;
}
