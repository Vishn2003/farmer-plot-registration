import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsRoot = path.resolve(__dirname, '../../uploads');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const FIELD_SUBDIRS = {
  plot_photo: 'photos',
  signature: 'signatures',
};

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const subdir = FIELD_SUBDIRS[file.fieldname];
    if (!subdir) {
      return cb(new Error(`Unexpected upload field: ${file.fieldname}`));
    }
    const targetDir = path.join(uploadsRoot, subdir);
    try {
      await fs.mkdir(targetDir, { recursive: true });
      cb(null, targetDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const ext =
      file.mimetype === 'image/png'
        ? '.png'
        : file.mimetype === 'image/webp'
          ? '.webp'
          : '.jpg';
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

export const uploadRegistrationFiles = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    cb(null, true);
  },
}).fields([
  { name: 'plot_photo', maxCount: 1 },
  { name: 'signature', maxCount: 1 },
]);

/**
 * Convert an uploaded Multer file into a public relative URL (/uploads/...).
 */
export function toUploadUrl(file) {
  const subdir = FIELD_SUBDIRS[file.fieldname];
  return `/uploads/${subdir}/${file.filename}`;
}

/**
 * Safely delete an uploaded file given its /uploads/... URL.
 */
export async function removeUploadedFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return;
  const relative = fileUrl.slice('/uploads/'.length);
  const fullPath = path.resolve(uploadsRoot, relative);
  if (!fullPath.startsWith(uploadsRoot)) return;
  try {
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing files during cleanup
  }
}
