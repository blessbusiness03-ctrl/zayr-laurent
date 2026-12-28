import {createHash} from 'node:crypto';
import {tx} from '../db.js';
import {protect,validImage} from '../utils/vault.js';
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

  upload(req, res, async err => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: MESSAGES[err.code] || 'Upload failed.' });
    }
    if (err) return next(err);
    if (!req.files?.length) return res.status(400).json({ error: 'No photo received.' });

    try {
      if(!req.files.every(validImage))return res.status(400).json({error:'Invalid image format.'});
      const urls=await Promise.all(req.files.map(f=>protect(f)));
      res.status(201).json({ urls });
    } catch (e) {

      res.status(502).json({ error: 'The photo could not be uploaded. Please try again shortly.' });
    }
  });
});

const receiveModel = multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1}}).single('model');
router.post('/model',(req,res)=>{
  receiveModel(req,res,async err=>{
    const ext=req.file?.originalname.split('.').pop().toLowerCase();
    if(err || !['gltf','glb'].includes(ext))return res.status(400).json({error:'Choose a GLB or embedded GLTF up to 10 MB.'});
    try {checkModel(req.file.buffer,ext);}
    catch {return res.status(400).json({error:'Use a self-contained glTF 2.0 model with embedded assets.'});}
    try {res.status(201).json({url:await protect(req.file,ext==='glb'?'model/gltf-binary':'model/gltf+json')});}
    catch {res.status(502).json({error:'Model upload failed. Try again.'});}
  });
});

router.post('/import',(req,res,next)=>upload(req,res,async error=>{
 if(error||!req.files?.length||!req.files.every(validImage))return res.status(400).json({error:'Choose one to eight valid photos per product.'});
 const signatures=req.files.map(f=>createHash('sha256').update(f.buffer).digest('hex')).sort();
 const id='import-'+createHash('sha256').update(signatures.join(':')).digest('hex').slice(0,32);
 try{
   const info=await tx(async db=>{
     await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[id]);
     if((await db.query('SELECT 1 FROM catalogue_revisions WHERE product_id=$1',[id])).rowCount)return {duplicate:true};
     const name=String(req.body.name||'').trim().slice(0,120);
     const save=async(state,payload)=>db.query('INSERT INTO catalogue_revisions(product_id,payload,state,action) VALUES($1,$2,$3,$4)',[id,JSON.stringify(payload),state,'folder import']);
     await save('processing',{name});
     const images=[];
     for(const image of req.files)images.push(await protect(image,image.mimetype,db.query.bind(db)));
     await save('needs-details',{name,images,price:null,stock:null,slug:'',description:'',sku:'',category:'',material:'',details:{},jewelleryType:'artificial'});
     return {id};
   });
   res.json(info);
 }catch(err){next(err);}
}));
export default router;
