import {colours} from '../utils/palette.js';
import { useState } from 'react';
import { imgUrl } from '../utils/format.js';

// Photo load na ho to gold background dikhta hai, toota hua icon nahi.
// priority: page ki sabse badi/pehli photo (hero, product) — turant load hoti hai (Google speed score ke liye)
export default function ProductImage({ product, src, alt, className = '', width = 800, priority = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  return (
    <div style={product?colours(product):undefined} data-jewel={product?true:undefined} className={`img-wrap ${className}`}>
      {!failed && (
        <img
          src={imgUrl(src, width)}
          alt={alt} width={width} height={width}
          srcSet={src.includes('res.cloudinary.com/') && width>320 ? [...new Set([320,480,768,width].filter(n=>n<=width))].map(n=>imgUrl(src,n)+' '+n+'w').join(', '):undefined}
          sizes={width>320?'(max-width: 700px) 95vw, (max-width: 1300px) 50vw, 720px':undefined}
          loading={priority ? 'eager' : 'lazy'}
          fetchpriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
