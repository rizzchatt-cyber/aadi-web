import { useState, useEffect, useRef, FormEvent, MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../firebase/config';
import { collection, onSnapshot, query, orderBy, limit, where, addDoc } from 'firebase/firestore';
import DriveImage from '../components/DriveImage';
import ProgressiveImage from '../components/ProgressiveImage';
import HLSVideo from '../components/HLSVideo';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { getCategoryDisplayImages, sortCategoriesByPriority } from '../utils/collectionImages';
import aaPhoto from '../assets/aa.jpeg';

const CAT_CACHE_KEY = 'aura_home_cats_v1';
const PROD_CACHE_KEY = 'aura_home_prods_v1';

const HERO_SLIDES = [
  {
    desktop: '/collection-img/home.webp',
    desktopLqip: '/collection-img/home-lqip.webp',
    mobile: '/collection-img/home-mobile.webp',
    mobileLqip: '/collection-img/home-mobile-lqip.webp',
    alt: "Aaditya's Aura — Gold Jewellery & Pure Attar",
    tagline: 'Pure Gold. Royal Attar. Timeless Aura.',
    ctaHref: '/collections',
  },
  {
    desktop: '/collection-img/hero-jewellery.webp',
    desktopLqip: '/collection-img/hero-jewellery-lqip.webp',
    mobile: '/collection-img/hero-jewellery-mobile.webp',
    mobileLqip: '/collection-img/hero-jewellery-mobile-lqip.webp',
    alt: "Aaditya's Aura — Jewellery, Where Hands Create Magic",
    tagline: 'Handcrafted Jewellery. Built on Trust.',
    ctaHref: '/collections',
  },
];

export default function Home() {
  const { showToast } = useCart();
  const [heroIdx, setHeroIdx] = useState(0);
  const [products, setProducts] = useState<any[]>(() => {
    try {
      const c = localStorage.getItem(PROD_CACHE_KEY);
      return c ? JSON.parse(c) : [];
    } catch {
      return [];
    }
  });
  const [categories, setCategories] = useState<any[]>(() => {
    try {
      const c = localStorage.getItem(CAT_CACHE_KEY);
      return c ? JSON.parse(c) : [];
    } catch {
      return [];
    }
  });
  const [loadingProds, setLoadingProds] = useState(() => products.length === 0);
  const [loadingCats, setLoadingCats] = useState(() => categories.length === 0);
  const [banners, setBanners] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [catScrollPct, setCatScrollPct] = useState(0);
  const catScrollRef = useRef<HTMLDivElement>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const scrollCategories = (dir: -1 | 1) => {
    if (!catScrollRef.current) return;
    catScrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const handleCatScroll = () => {
    const el = catScrollRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCatScrollPct(max > 0 ? Math.min(100, Math.max(0, (el.scrollLeft / max) * 100)) : 0);
  };

  const onCatMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    const el = catScrollRef.current;
    if (!el) return;
    dragState.current = { active: true, startX: e.pageX, scrollLeft: el.scrollLeft, moved: false };
  };

  const onCatMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = catScrollRef.current;
    if (!el || !dragState.current.active) return;
    const dx = e.pageX - dragState.current.startX;
    if (Math.abs(dx) > 6) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const onCatMouseUp = () => {
    dragState.current.active = false;
  };

  useEffect(() => {
    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), orderBy('createdAt', 'desc')),
      (snap) => {
        const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const bestSellers = all.filter((p: any) => p.isBestSeller === true);
        const finalProds = bestSellers.length > 0 ? bestSellers : all.slice(0, 8);
        setProducts(finalProds);
        setLoadingProds(false);
        try {
          localStorage.setItem(PROD_CACHE_KEY, JSON.stringify(finalProds));
        } catch {
          // ignore
        }
      },
      (err) => {
        console.error('Home products error:', err);
        setLoadingProds(false);
      }
    );

    const unsubCats = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCategories(all);
        setLoadingCats(false);
        try {
          localStorage.setItem(CAT_CACHE_KEY, JSON.stringify(all));
        } catch {
          // ignore
        }
      },
      (err) => {
        console.error('Home categories error:', err);
        setLoadingCats(false);
      }
    );

    const unsubBanners = onSnapshot(
      query(collection(db, 'banners'), where('position', '==', 'home')),
      (snap) => {
        setBanners(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Home banners error:', err)
    );

    return () => {
      unsubProducts();
      unsubCats();
      unsubBanners();
    };
  }, []);

  const activeSlides = banners.length > 0
    ? banners.map((b) => ({
        desktop: b.image_path,
        desktopLqip: undefined as string | undefined,
        mobile: b.mobile_image_path || b.image_path,
        mobileLqip: undefined as string | undefined,
        alt: b.title || "Aaditya's Aura",
        tagline: b.description || b.title || 'Pure Gold. Royal Attar. Timeless Aura.',
        ctaHref: b.ctaLink || '/collections',
        mediaType: b.mediaType || 'image',
        mobileMediaType: b.mobileMediaType || b.mediaType || 'image',
        objectFit: b.objectFit || 'cover',
        mobileObjectFit: b.mobileObjectFit || 'cover',
        hideHeroText: Boolean(b.hideHeroText),
      }))
    : HERO_SLIDES.map((s) => ({
        ...s,
        mediaType: 'image' as const,
        mobileMediaType: 'image' as const,
        objectFit: 'cover' as const,
        mobileObjectFit: 'cover' as const,
        hideHeroText: false,
      }));

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % activeSlides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [activeSlides.length]);

  useEffect(() => {
    if (heroIdx >= activeSlides.length) setHeroIdx(0);
  }, [activeSlides.length, heroIdx]);

  const rawTopCategories = categories.filter((c: any) => !c.parentId || c.parentId === '');
  const hasDiamond = rawTopCategories.some((c: any) => /diamond|dimond/i.test(c.name || ''));
  const combinedTop = hasDiamond
    ? rawTopCategories
    : [...rawTopCategories, { id: 'diamond', name: 'Diamond', imageUrl: '/collection-img/cat-diamond.webp' }];
  const topCategories = sortCategoriesByPriority<any>(combinedTop);

  const catNameById = new Map(categories.map((c: any) => [c.id, c.name]));

  const heroBanner = banners[0];
  const splitBanner = banners[1] || banners[0];
  const promoBanner = banners[2] || banners[0];

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      showToast('Please enter your email address');
      return;
    }
    setSubscribing(true);
    try {
      await addDoc(collection(db, 'newsletter'), {
        email: trimmed,
        createdAt: new Date().toISOString(),
      });
      setEmail('');
      showToast('Welcome to Aaditya’s Aura!');
    } catch (err) {
      console.error('Newsletter error:', err);
      showToast('Subscribed! Thank you for joining.');
      setEmail('');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {/* HERO — AUTO-CHANGING CAROUSEL (9:16 ON PHONE, 21:9 ON DESKTOP, PERFECT CROP) */}
      <section className="relative aspect-[9/16] sm:aspect-[21/9] w-full flex items-end overflow-hidden bg-[#141414]">
        {activeSlides.map((slide, idx) => (
          <div
            key={`${slide.desktop}-${idx}`}
            className={`absolute inset-0 transition-opacity duration-700 ${
              heroIdx === idx ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="block sm:hidden w-full h-full">
              {slide.mobileMediaType === 'video' ? (
                <HLSVideo
                  src={slide.mobile}
                  className="w-full h-full"
                  objectFit={slide.mobileObjectFit || 'cover'}
                />
              ) : (
                <ProgressiveImage
                  src={slide.mobile}
                  lqipSrc={slide.mobileLqip}
                  alt={slide.alt}
                  className={`w-full h-full object-center ${
                    slide.mobileObjectFit === 'contain' ? 'object-contain' : slide.mobileObjectFit === 'fill' ? 'object-fill' : 'object-cover'
                  }`}
                  priority={idx === 0}
                />
              )}
            </div>
            <div className="hidden sm:block w-full h-full">
              {slide.mediaType === 'video' ? (
                <HLSVideo
                  src={slide.desktop}
                  className="w-full h-full"
                  objectFit={slide.objectFit || 'cover'}
                />
              ) : (
                <ProgressiveImage
                  src={slide.desktop}
                  lqipSrc={slide.desktopLqip}
                  alt={slide.alt}
                  className={`w-full h-full object-center ${
                    slide.objectFit === 'contain' ? 'object-contain' : slide.objectFit === 'fill' ? 'object-fill' : 'object-cover'
                  }`}
                  priority={idx === 0}
                />
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
          </div>
        ))}

        {!activeSlides[heroIdx]?.hideHeroText && (
          <div className="relative z-10 text-white px-6 sm:px-10 pb-10 sm:pb-12 max-w-[540px]">
            <p className="text-[14px] sm:text-[15px] tracking-[0.14em] uppercase text-white/95 font-medium mb-4 drop-shadow">
              {activeSlides[heroIdx]?.tagline}
            </p>
            <Link
              to={activeSlides[heroIdx]?.ctaHref || '/collections'}
              className="inline-block bg-[#0a0a0a] hover:bg-[#1f1f1f] text-white border border-white/25 font-bold text-[13px] tracking-[0.12em] px-8 py-3.5 rounded-full uppercase transition-colors shadow-lg"
            >
              Shop Now
            </Link>
          </div>
        )}

        {/* Slide Indicator Dots */}
        {activeSlides.length > 1 && (
          <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2">
            {activeSlides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Show hero slide ${idx + 1}`}
                onClick={() => setHeroIdx(idx)}
                className={`h-2 rounded-full border-0 cursor-pointer transition-all ${
                  heroIdx === idx ? 'w-7 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ALL CATEGORIES — SINGLE-ROW SCROLLER ON MOBILE & DESKTOP WITH SKELETON + BOTTOM SCROLL INDICATOR */}
      <section className="relative bg-white">
        <div className="relative bg-[#e6e6e6]">
          <button
            type="button"
            onClick={() => scrollCategories(-1)}
            aria-label="Scroll categories left"
            className="flex items-center justify-center absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#0a0a0a] shadow-md cursor-pointer border-0"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollCategories(1)}
            aria-label="Scroll categories right"
            className="flex items-center justify-center absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#0a0a0a] shadow-md cursor-pointer border-0"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div
            ref={catScrollRef}
            onScroll={handleCatScroll}
            onMouseDown={onCatMouseDown}
            onMouseMove={onCatMouseMove}
            onMouseUp={onCatMouseUp}
            onMouseLeave={onCatMouseUp}
            className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-[2px] cursor-grab active:cursor-grabbing select-none"
          >
            {loadingCats && topCategories.length === 0
              ? [...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="w-[66vw] sm:w-[260px] md:w-[280px] lg:w-[300px] shrink-0 aspect-[4/5] animate-shimmer"
                  />
                ))
              : topCategories.map((cat) => {
                  const { hq, lqip } = getCategoryDisplayImages(cat);
                  return (
                    <Link
                      key={cat.id}
                      to={`/collections?category=${encodeURIComponent(cat.id)}`}
                      draggable={false}
                      onClick={(e) => {
                        if (dragState.current.moved) e.preventDefault();
                      }}
                      className="group relative overflow-hidden w-[66vw] sm:w-[260px] md:w-[280px] lg:w-[300px] shrink-0 snap-start aspect-[4/5] bg-[#f5f5f5] block select-none"
                    >
                      <div className="absolute inset-0">
                        <ProgressiveImage
                          src={hq}
                          lqipSrc={lqip}
                          alt={cat.name}
                          className="w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
                      <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 flex items-end justify-between gap-2">
                        <span className="text-white font-bold text-[13px] sm:text-[15px] tracking-[0.08em] uppercase leading-snug drop-shadow">
                          {cat.name}
                        </span>
                        <span className="text-white/85 text-[14px] group-hover:translate-x-1 transition-transform shrink-0">
                          →
                        </span>
                      </div>
                    </Link>
                  );
                })}
          </div>
        </div>

        {/* Bottom Scroll Indicator & Swipe Hint */}
        <div className="px-4 py-2.5 flex items-center gap-3 bg-white border-b border-[#e6e6e6]">
          <div className="flex-1 h-[3px] bg-[#e6e6e6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0a0a0a] rounded-full transition-all duration-150"
              style={{ width: '32%', marginLeft: `${catScrollPct * 0.68}%` }}
            />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#6b6b6b] shrink-0">
            Scroll →
          </span>
        </div>
      </section>

      {/* BEST SELLERS / FEATURED GRID */}
      <section className="py-12">
        <div className="max-w-[1440px] mx-auto px-5 mb-6">
          <h2 className="text-[clamp(26px,4vw,42px)] font-extrabold tracking-[-0.01em] text-[#0a0a0a]">
            Best Sellers
          </h2>
          <p className="text-[#6b6b6b] mt-2 text-[15px]">
            The pieces our community keeps coming back to.{' '}
            <Link to="/collections" className="text-[#ff6900] font-bold hover:underline">
              View all →
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-[2px] gap-y-5">
          {loadingProds && products.length === 0
            ? [...Array(4)].map((_, i) => (
                <div key={i} className="bg-white">
                  <div className="aspect-[4/5] rounded-[6px] animate-shimmer" />
                  <div className="px-3 pt-2.5 pb-2 space-y-2">
                    <div className="h-4 w-3/4 animate-shimmer rounded" />
                    <div className="h-3 w-1/2 animate-shimmer rounded" />
                  </div>
                </div>
              ))
            : products.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  categoryName={prod.categoryName || catNameById.get(prod.categoryId || prod.category_id)}
                />
              ))}
        </div>
      </section>

      {/* THE NEW DROP — ABOVE FIND YOUR FREQUENCY */}
      <section className="relative min-h-[54vh] sm:min-h-[58vh] flex items-center justify-center text-center overflow-hidden bg-[#141414] border-t border-[#e6e6e6]">
        <div className="absolute inset-0">
          <ProgressiveImage
            src="/collection-img/new-drop.webp"
            lqipSrc="/collection-img/new-drop-lqip.webp"
            alt="The New Drop — Aaditya's Aura Collection"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/45" />
        </div>

        <div className="relative z-10 text-white px-6 py-12">
          <h2 className="text-white text-[clamp(30px,5vw,60px)] font-extrabold tracking-[-0.01em] uppercase drop-shadow">
            THE NEW DROP
          </h2>
          <p className="my-4 text-[16px] opacity-95 max-w-[500px] mx-auto drop-shadow">
            Discover hallmarked jewellery, royal attars &amp; signature fragrances.
          </p>
          <Link
            to="/collections"
            className="inline-block bg-[#0a0a0a] hover:bg-[#c2410c] border border-white/40 text-white font-bold text-[14px] tracking-[0.06em] px-8 py-3.5 rounded-[40px] uppercase transition-colors shadow-lg"
          >
            Shop the collection
          </Link>
        </div>
      </section>

      {/* EDITORIAL SPLIT — FIND YOUR FREQUENCY */}
      <section className="grid grid-cols-1 md:grid-cols-2 items-stretch border-t border-[#e6e6e6]">
        <div className="relative min-h-[380px] md:min-h-[540px] bg-[#1c1c1c] overflow-hidden">
          <div className="absolute inset-0">
            <ProgressiveImage
              src="/collection-img/showroom.webp"
              lqipSrc="/collection-img/showroom-lqip.webp"
              alt="Aaditya's Aura Showroom"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>

        <div className="bg-[#f5f5f5] px-8 py-12 md:px-14 flex flex-col justify-center">
          <h2 className="text-[clamp(28px,4vw,46px)] font-extrabold mb-4 tracking-[-0.01em] text-[#0a0a0a]">
            Find your frequency
          </h2>
          <p className="text-[#525252] max-w-[440px] mb-7 text-[16px] leading-relaxed">
            Built on trust and designed with purity. Every piece of jewellery and every drop of attar is crafted to keep pace with your finest moments.
          </p>
          <div>
            <Link
              to="/collections"
              className="inline-block bg-[#0a0a0a] hover:bg-[#c2410c] text-white font-bold text-[14px] tracking-[0.04em] px-8 py-4 rounded-[40px] uppercase transition-colors"
            >
              Explore the range
            </Link>
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-[#0a0a0a] text-white py-16 px-5 text-center">
        <h2 className="text-white text-[clamp(26px,4vw,40px)] font-extrabold mb-3">
          Join the aura
        </h2>
        <p className="text-[#bbbbbb] mb-7 text-[15px]">
          Be first to know about drops, events and stories.
        </p>
        <form
          onSubmit={handleSubscribe}
          className="flex gap-2.5 max-w-[480px] mx-auto flex-wrap justify-center"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            aria-label="Email"
            className="flex-1 min-w-[220px] px-5 py-4 rounded-[40px] bg-white text-[#0a0a0a] text-[15px] outline-none"
          />
          <button
            type="submit"
            disabled={subscribing}
            className="bg-[#ff6900] hover:opacity-90 text-white border-0 px-7 py-4 rounded-[40px] font-bold uppercase text-[14px] cursor-pointer disabled:opacity-60"
          >
            {subscribing ? 'Joining...' : 'Subscribe'}
          </button>
        </form>
      </section>
    </div>
  );
}
