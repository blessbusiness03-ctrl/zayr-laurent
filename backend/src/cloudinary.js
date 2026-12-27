import { v2 as cloudinary } from 'cloudinary';
import { config } from './config.js';

// CLOUDINARY_URL env variable se SDK apne aap configure hota hai
export const cloudinaryReady = () => Boolean(config.cloudinaryUrl);

if (cloudinaryReady()) cloudinary.config({ secure: true });

// Photo (Buffer ya file path) Cloudinary par bhejo, https link wapas
export function uploadImage(source, { folder = 'products' } = {}) {
  const options = {
    folder: `${config.cloudinaryFolder}/${folder}`,
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
  };
  if (typeof source === 'string') {
    return cloudinary.uploader.upload(source, options).then(r => r.secure_url);
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      err ? reject(err) : resolve(result.secure_url)
    );
    stream.end(source);
  });
}

export function uploadModel(buffer, extension) {
  return new Promise((resolve,reject)=>{
    const stream=cloudinary.uploader.upload_stream({
      resource_type:'raw',folder:config.cloudinaryFolder+'/hero',
      public_id:crypto.randomUUID()+'.'+extension,overwrite:false
    },(error,result)=>error?reject(error):resolve(result.secure_url));
    stream.end(buffer);
  });
}
