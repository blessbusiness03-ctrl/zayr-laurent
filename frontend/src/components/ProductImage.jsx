import { useState } from 'react';
import { imgUrl } from '../utils/format.js';

// Photo load na ho to gold background dikhta hai, toota hua icon nahi.
export default function ProductImage({ src, alt, className = '', width = 800 }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  return (
    <div className={`img-wrap ${className}`}>
      {!failed && <img src={imgUrl(src, width)} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />}
    </div>
  );
}
