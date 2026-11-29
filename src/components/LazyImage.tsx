import React, { useEffect, useRef, useState } from 'react';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  width?: string | number;
  height?: string | number;
  className?: string;
  hero?: boolean;
}

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const LazyImage = React.forwardRef<HTMLImageElement, LazyImageProps>(
  ({ src, alt, width, height, className = '', hero = false, onLoad, onError, ...props }, forwardedRef) => {
    const internalRef = useRef<HTMLImageElement>(null);
    const [shouldLoad, setShouldLoad] = useState(hero);
    const loadedRef = useRef(false);

    const setRefs = (node: HTMLImageElement) => {
      internalRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const getOptimizedSrc = (url: any) => {
      if (!url || typeof url !== 'string') return '';
      if (url.startsWith('data:') || url.startsWith('/')) return url;

      let absoluteUrl = url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        absoluteUrl = 'https://' + url;
      }

      if (
        absoluteUrl.includes('localhost') ||
        absoluteUrl.includes('127.0.0.1') ||
        absoluteUrl.includes('placehold.co') ||
        absoluteUrl.startsWith('blob:')
      ) {
        return absoluteUrl;
      }

      if (absoluteUrl.includes('googleusercontent.com') || absoluteUrl.includes('drive.google.com')) {
        return absoluteUrl;
      }

      try {
        const proxyUrl = new URL('https://wsrv.nl/');
        proxyUrl.searchParams.set('url', absoluteUrl);
        proxyUrl.searchParams.set('output', 'webp');
        proxyUrl.searchParams.set('q', '75');
        return proxyUrl.toString();
      } catch {
        return url;
      }
    };

    useEffect(() => {
      loadedRef.current = false;
      setShouldLoad(hero);
    }, [src, hero]);

    useEffect(() => {
      if (hero) {
        setShouldLoad(true);
        return;
      }
      const el = internalRef.current;
      if (!el) return;

      let enterTimer: number | undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (entry.isIntersecting) {
            // Brief 55ms settle delay so fast-scrolling past items skips them completely
            window.clearTimeout(enterTimer);
            enterTimer = window.setTimeout(() => {
              setShouldLoad(true);
            }, 55);
          } else {
            window.clearTimeout(enterTimer);
            // If user scrolled away before it finished loading, cancel loading it
            if (!loadedRef.current) {
              setShouldLoad(false);
            }
          }
        },
        { rootMargin: '220px 0px', threshold: 0.01 }
      );

      observer.observe(el);
      return () => {
        window.clearTimeout(enterTimer);
        observer.disconnect();
      };
    }, [hero, src]);

    const optimizedSrc = shouldLoad ? getOptimizedSrc(src) : TRANSPARENT_PIXEL;

    return (
      <img
        ref={setRefs}
        className={`lazy-img ${className}`}
        src={optimizedSrc}
        alt={alt || 'Image'}
        width={width}
        height={height}
        loading={hero ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={hero ? 'high' : shouldLoad ? 'high' : 'low'}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          if (shouldLoad) {
            loadedRef.current = true;
            onLoad?.(e);
          }
        }}
        onError={(e) => {
          if (shouldLoad) {
            onError?.(e);
          }
        }}
        {...props}
      />
    );
  }
);
