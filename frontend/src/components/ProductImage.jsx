import { useState } from 'react';
import { imgUrl } from '../utils/format.js';

// Photo load na ho to gold background dikhta hai, toota hua icon nahi.
// priority: page ki sabse badi/pehli photo (hero, product) — turant load hoti hai (Google speed score ke liye)
export default function ProductImage({ src, alt, className = '', width = 800, priority = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  return (
    <div className={`img-wrap ${className}`}>
      {!failed && (
        <img
          src={imgUrl(src, width)}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchpriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
