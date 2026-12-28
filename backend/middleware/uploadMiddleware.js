import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowedExt = /\.(jpe?g|png|webp|gif)$/i;
  const allowedMime = /^image\/(jpeg|png|webp|gif)$/i;
  if (allowedExt.test(file.originalname) && allowedMime.test(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed');
    err.statusCode = 400;
    cb(err, false);
  }
};

export const uploadProductImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadProductImages = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: 10 },
]);

const mediaFileFilter = (_req, file, cb) => {
  const allowedExt = /\.(jpe?g|png|webp|gif|mp4|webm|mov)$/i;
  const allowedMime = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/i;
  if (allowedExt.test(file.originalname) && allowedMime.test(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only image (JPG, PNG, WEBP, GIF) and video (MP4, WEBM, MOV) files are allowed');
    err.statusCode = 400;
    cb(err, false);
  }
};

export const uploadReviewPhotos = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: { fileSize: 25 * 1024 * 1024 },
}).fields([
  { name: 'photos', maxCount: 5 },
  { name: 'videos', maxCount: 2 },
]);

export const uploadFestivalMedia = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: { fileSize: 25 * 1024 * 1024 },
}).single('media');

export { uploadsDir };
