import { useState } from 'react';

// Photo load na ho to gold background dikhta hai, toota hua icon nahi.
export default function ProductImage({ src, alt, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  return (
    <div className={`img-wrap ${className}`}>
      {!failed && <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />}
    </div>
  );
}
