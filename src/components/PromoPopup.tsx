import { useState, useEffect, MouseEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

const TARGET_URL = '/collections';
const TARGET_PATH = '/collections';
const AD_IMAGE_SRC = '/collection-img/new-year-sale-ad.webp';

let hasShownOnOpen = false;

export default function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (hasShownOnOpen) return;
    if (pathname === TARGET_PATH || pathname.startsWith('/admin')) return;

    const preload = new Image();
    preload.src = AD_IMAGE_SRC;

    const timer = window.setTimeout(() => {
      hasShownOnOpen = true;
      setIsOpen(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleClose = () => setIsOpen(false);

  const handleAdClick = (e: MouseEvent<HTMLAnchorElement>) => {
    setIsOpen(false);

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    const host = window.location.hostname;
    if (
      host === 'www.aadityasaura.com' ||
      host === 'aadityasaura.com' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.')
    ) {
      e.preventDefault();
      navigate(TARGET_PATH);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleClose}
          className="fixed inset-0 z-[250] bg-black/35 backdrop-blur-md backdrop-saturate-150 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Aaditya's Aura New Year Sale"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[390px] rounded-[24px] overflow-hidden bg-[#140b12]/90 border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
          >
            {/* iOS-style Cut / Close Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close promotion"
              className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white border border-white/25 shadow-lg flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <a
              href={TARGET_URL}
              onClick={handleAdClick}
              aria-label="Shop the Aaditya's Aura New Year Sale"
              className="block w-full cursor-pointer focus:outline-none"
            >
              <img
                src={AD_IMAGE_SRC}
                alt="Aaditya's Aura Happy New Year - New Year Sale"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                draggable={false}
                className="block w-full h-auto max-h-[calc(84dvh-72px)] object-contain select-none"
              />
              <div className="bg-[#0a0a0a] px-4 py-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e7c77a]">
                  New Year Sale
                </p>
                <p className="mt-1 text-[11px] font-medium text-white">
                  Free shipping on orders over ₹999 · Shop the collection
                </p>
              </div>
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
