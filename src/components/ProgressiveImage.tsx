import { useState, useRef, useEffect } from 'react';

interface ProgressiveImageProps {
  src: string;
  lqipSrc?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export default function ProgressiveImage({
  src,
  lqipSrc,
  alt,
  className = '',
  priority = false,
}: ProgressiveImageProps) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  return (
    <span className="relative block w-full h-full overflow-hidden select-none">
      {lqipSrc && !loaded && (
        <img
          src={lqipSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${className} blur-md scale-105 transition-opacity duration-300 pointer-events-none select-none`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        draggable={false}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        className={`${className} pointer-events-none select-none transition-opacity duration-500 ${
          loaded || !lqipSrc ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </span>
  );
}
