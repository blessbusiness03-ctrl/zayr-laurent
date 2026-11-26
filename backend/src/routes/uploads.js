import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { MAX_IMAGES } from '../utils/validate.js';

const router = Router();

// Sirf in photo formats ki ijaazat. Extension hum khud tay karte hain, user ke file naam se nahi.
const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype]}`),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'type'));
  },
}).array('images', MAX_IMAGES);

const MESSAGES = {
  LIMIT_FILE_SIZE: `Har photo ${config.maxUploadMb} MB se chhoti honi chahiye`,
  LIMIT_FILE_COUNT: `Ek baar mein zyada se zyada ${MAX_IMAGES} photos`,
  LIMIT_UNEXPECTED_FILE: 'Sirf JPG, PNG, WEBP ya AVIF photo upload karein',
};

// POST /api/admin/uploads  (multipart/form-data, field: "images")
router.post('/', (req, res, next) => {
  upload(req, res, err => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: MESSAGES[err.code] || 'Upload fail hua' });
    }
    if (err) return next(err);
    if (!req.files?.length) return res.status(400).json({ error: 'Koi photo nahi mili' });
    res.status(201).json({ urls: req.files.map(f => `/uploads/${f.filename}`) });
  });
});

export default router;
