import multer from 'multer';
import AppError from '../utils/AppError.js';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_LEAF_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadLeafImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_LEAF_IMAGE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIMES.has(String(file.mimetype || '').toLowerCase())) {
      cb(
        new AppError(
          'Unsupported file type. Please upload a JPEG, PNG, or WEBP leaf image.',
          400
        )
      );
      return;
    }
    cb(null, true);
  },
});
