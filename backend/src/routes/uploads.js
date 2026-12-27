import { checkModel } from '../utils/hero.js';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { MAX_IMAGES } from '../utils/validate.js';
import { cloudinaryReady, uploadImage, uploadModel } from '../cloudinary.js';

const router = Router();

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

// Photo pehle memory mein aati hai, phir seedha Cloudinary par jaati hai (server ke disk par kuch nahi)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'type'));
  },
}).array('images', MAX_IMAGES);

const MESSAGES = {
  LIMIT_FILE_SIZE: `Each photo must be under ${config.maxUploadMb} MB.`,
  LIMIT_FILE_COUNT: `Up to ${MAX_IMAGES} photos at a time.`,
  LIMIT_UNEXPECTED_FILE: 'Please upload JPG, PNG, WEBP or AVIF images only.',
};

// POST /api/admin/uploads  (multipart/form-data, field: "images")
router.post('/', (req, res, next) => {
  if (!cloudinaryReady()) {
    return res.status(503).json({ error: 'Photo uploads are disabled. Set CLOUDINARY_URL on the server.' });
  }
  upload(req, res, async err => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: MESSAGES[err.code] || 'Upload failed.' });
    }
    if (err) return next(err);
    if (!req.files?.length) return res.status(400).json({ error: 'No photo received.' });

    try {
      const urls = await Promise.all(req.files.map(f => uploadImage(f.buffer)));
      res.status(201).json({ urls });
    } catch (e) {
      console.error('✗ Cloudinary upload fail:', e.message || e);
      res.status(502).json({ error: 'The photo could not be uploaded. Please try again shortly.' });
    }
  });
});

const receiveModel = multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1}}).single('model');
router.post('/model',(req,res)=>{
  if(!cloudinaryReady())return res.status(503).json({error:'Cloudinary is not configured.'});
  receiveModel(req,res,async err=>{
    const ext=req.file?.originalname.split('.').pop().toLowerCase();
    if(err || !['gltf','glb'].includes(ext))return res.status(400).json({error:'Choose a GLB or embedded GLTF up to 10 MB.'});
    try {checkModel(req.file.buffer,ext);}
    catch {return res.status(400).json({error:'Use a self-contained glTF 2.0 model with embedded assets.'});}
    try {res.status(201).json({url:await uploadModel(req.file.buffer,ext)});}
    catch {res.status(502).json({error:'Model upload failed. Check Cloudinary settings.'});}
  });
});

export default router;
