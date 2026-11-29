import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import ProgressiveImage from './ProgressiveImage';

const SESSION_KEY = 'aura_bf_promo_seen_v1';

export default function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) return;

    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      sessionStorage.setItem(SESSION_KEY, '1');
      setIsOpen(true);
    };

    const timer = window.setTimeout(show, 3000);

    const onScroll = () => {
      if (window.scrollY > 140) {
        window.clearTimeout(timer);
        show();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleClose = () => setIsOpen(false);

  const handleShopNow = () => {
    setIsOpen(false);
    navigate('/collections');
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
          className="fixed inset-0 z-[250] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Black Friday Sale"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[390px] bg-[#0a0a0a] rounded-[20px] overflow-hidden shadow-2xl border border-white/15"
          >
            {/* Cut / Close Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close offer popup"
              className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/75 hover:bg-[#ff6900] text-white border border-white/25 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Fast Progressive WebP Image */}
            <div
              onClick={handleShopNow}
              className="relative aspect-[4/5] w-full bg-[#0a0a0a] cursor-pointer"
            >
              <ProgressiveImage
                src="/collection-img/black-friday.webp"
                lqipSrc="/collection-img/black-friday-lqip.webp"
                alt="Aaditya's Aura Black Friday Sale"
                className="w-full h-full object-cover object-center"
                priority={true}
              />
            </div>

            {/* Bottom CTA Bar in Our Theme */}
            <div className="bg-[#0a0a0a] px-4 py-3.5 flex items-center justify-between gap-3 border-t border-white/10">
              <div className="text-white">
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/60 font-semibold">
                  Limited Time
                </p>
                <p className="text-[14px] font-bold tracking-wide">
                  Black Friday Exclusive
                </p>
              </div>
              <button
                type="button"
                onClick={handleShopNow}
                className="bg-[#ff6900] hover:opacity-90 text-white border-0 px-6 py-2.5 rounded-full font-bold text-[12px] uppercase tracking-[0.1em] cursor-pointer transition-opacity shrink-0"
              >
                Shop Now
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
