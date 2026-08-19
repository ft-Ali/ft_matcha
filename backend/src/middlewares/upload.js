import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_IMAGE_DIMENSION = 2400;

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    return cb(new Error('Format non autorisé (jpg, png ou webp)'));
  }
  cb(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('photo');

async function storePhoto(req) {
  if (!req.file) return;

  let metadata;
  try {
    const image = sharp(req.file.buffer, {
      animated: false,
      failOn: 'error',
      limitInputPixels: MAX_IMAGE_PIXELS,
    });
    metadata = await image.metadata();
    if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
      throw new Error('Format non autorisé');
    }

    const filename = `${crypto.randomBytes(16).toString('hex')}.webp`;
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    await image
      .rotate()
      .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toFile(path.join(UPLOADS_DIR, filename));

    req.file = { filename };
  } catch {
    throw new Error('Le fichier doit être une image valide au format jpg, png ou webp');
  }
}

export function uploadPhoto(req, res, next) {
  upload(req, res, async (err) => {
    if (err) return next(err);
    try {
      await storePhoto(req);
      next();
    } catch (error) {
      next(error);
    }
  });
}
