import { useState, useRef, useEffect } from 'react';
import { getImageFallbacks } from '../utils/imageFormatter';
import { LazyImage } from './LazyImage';

interface DriveImageProps {
  src: string | undefined | null;
  alt: string;
  className?: string;
  onError?: () => void;
  priority?: boolean;
}

export default function DriveImage({ src, alt, className = '', onError, priority = false }: DriveImageProps) {
  const fallbacks = getImageFallbacks(src);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const primaryUrl = fallbacks[0] || '';
  const lqipUrl = primaryUrl.includes('lh3.googleusercontent.com/d/')
    ? primaryUrl.replace(/=w\d+$/, '=w120')
    : null;

  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [src, priority]);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src, index]);

  return (
    <span className="relative flex items-center justify-center w-full h-full overflow-hidden">
      {/* Low-quality blurred preview while full-res loads */}
      {!loaded && lqipUrl && (
        <img
          src={lqipUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover blur-md scale-105 ${className}`}
        />
      )}
      {!loaded && !lqipUrl && (
        <span className="absolute inset-0 bg-[#f5f5f5] animate-shimmer" aria-hidden="true" />
      )}
      <LazyImage
        ref={imgRef}
        src={fallbacks[index] || 'https://placehold.co/800x800?text=Product'}
        alt={alt}
        hero={priority}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onError={() => {
          if (index < fallbacks.length - 1) {
            setIndex((i) => i + 1);
          } else {
            setLoaded(true);
            onError?.();
          }
        }}
        onLoad={() => setLoaded(true)}
      />
    </span>
  );
}
