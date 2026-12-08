import { useState, useEffect, useMemo, useRef, MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../firebase/config';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import ProductCard from '../components/ProductCard';
import ProgressiveImage from '../components/ProgressiveImage';
import { getCategoryDisplayImages, sortCategoriesByPriority } from '../utils/collectionImages';
import { mergeWithLocalProducts } from '../utils/featuredLocalProducts';
import { isFragranceProduct, getFragrancePricing } from '../utils/fragranceHelpers';

const CAT_CACHE_KEY = 'aura_home_cats_v1';
const COLL_PROD_CACHE_KEY = 'aura_collections_prods_v1';

const SILVER_CAT_ID = '1xgNiNC1zl7eUIQwrbhw';

interface SilverSubItem {
  id: string;
  name: string;
  keywords: string[];
  catIds?: string[];
}

interface SilverGroup {
  id: string;
  name: string;
  items: SilverSubItem[];
}

const SILVER_GROUPS: SilverGroup[] = [
  {
    id: 'silver-mens',
    name: 'Mens',
    items: [
      { id: 'silver-mens-chain', name: 'Chain', keywords: ['chain'], catIds: ['7S3U8OvKJ9OwWxhJJnQH'] },
      { id: 'silver-mens-ring', name: 'Ring', keywords: ['ring'] },
      { id: 'silver-mens-kada', name: 'Kada', keywords: ['kada'] },
      { id: 'silver-mens-bracelet', name: 'Bracelet', keywords: ['bracelet'] },
      { id: 'silver-mens-bali', name: 'Bali', keywords: ['bali', 'earring', 'stud'] },
    ],
  },
  {
    id: 'silver-womens',
    name: 'Women’s',
    items: [
      { id: 'silver-womens-payal', name: 'Payal', keywords: ['payal', 'anklet'], catIds: ['FWkYLKCjRrcQna2r4kE1'] },
      { id: 'silver-womens-bichiya', name: 'Bichiya', keywords: ['bichiya', 'toe'], catIds: ['UDnRJP9wLDNrtrml8dyj'] },
      { id: 'silver-womens-chain', name: 'Chain', keywords: ['chain'], catIds: ['DRyDZjcO3Eb2RZ6SqRvl'] },
      { id: 'silver-womens-ring', name: 'Ring', keywords: ['ring'], catIds: ['OZRIYAM5fEP7LLGP4I8q'] },
      { id: 'silver-womens-bracelet', name: 'Bracelet', keywords: ['bracelet'], catIds: ['rAGO3KlljH7yN8AWQ3yl'] },
      { id: 'silver-womens-earrings', name: 'Earrings', keywords: ['earring', 'jhumka', 'stud'] },
    ],
  },
  {
    id: 'silver-kids',
    name: 'Kids',
    items: [
      { id: 'silver-kids-bichiya', name: 'Bichiya', keywords: ['bichiya', 'kid', 'baby'] },
      { id: 'silver-kids-payal', name: 'Payal', keywords: ['payal', 'anklet', 'kid', 'baby'] },
      { id: 'silver-kids-kada', name: 'Kada', keywords: ['kada', 'bangle', 'kid', 'baby'] },
      { id: 'silver-kids-bracelet', name: 'Bracelet', keywords: ['bracelet', 'nazariya', 'kid', 'baby'] },
      { id: 'silver-kids-chain', name: 'Chain', keywords: ['chain', 'kid', 'baby'] },
    ],
  },
  {
    id: 'silver-article',
    name: 'Silver Article',
    items: [
      { id: 'silver-article-lota', name: 'Lota & Glass', keywords: ['lota', 'glass', 'utensil'], catIds: ['iyystKUvf2p98aXqx16b'] },
      { id: 'silver-article-idol', name: 'Idols & Frames', keywords: ['ganesha', 'idol', 'murti', 'frame', 'chalisa'] },
      { id: 'silver-article-pooja', name: 'Pooja Thali', keywords: ['thali', 'diya', 'pooja', 'kalash', 'bell'] },
      { id: 'silver-article-gift', name: 'Gift Articles', keywords: ['gift', 'coin', 'bowl', 'box'], catIds: ['PyJCOwdqabXTqNGy3Viu'] },
    ],
  },
];

export default function Collections() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [products, setProducts] = useState<any[]>(() => {
    try {
      const c = localStorage.getItem(COLL_PROD_CACHE_KEY);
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
  const [activeCategory, setActiveCategory] = useState(initialCat);
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [activeSilverItem, setActiveSilverItem] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(24);
  const [loading, setLoading] = useState(() => products.length === 0);
  const [loadingCats, setLoadingCats] = useState(() => categories.length === 0);
  const [catScrollPct, setCatScrollPct] = useState(0);
  const catScrollRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const scrollCats = (dir: -1 | 1) => {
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
    setActiveCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('q') || '');
    setActiveSubCategory(null);
    setActiveSilverItem(null);
    setVisibleCount(24);
  }, [searchParams]);

  useEffect(() => {
    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = mergeWithLocalProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setProducts(list);
        setLoading(false);
        try {
          localStorage.setItem(COLL_PROD_CACHE_KEY, JSON.stringify(list));
        } catch {
          // ignore
        }
      },
      (err) => {
        console.error('Collections products error:', err);
        setLoading(false);
      }
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCategories(list);
        setLoadingCats(false);
        try {
          localStorage.setItem(CAT_CACHE_KEY, JSON.stringify(list));
        } catch {
          // ignore
        }
      },
      (err) => {
        console.error('Collections categories error:', err);
        setLoadingCats(false);
      }
    );

    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);

  const topLevelCats = useMemo(() => {
    const raw = categories.filter((c) => !c.parentId || c.parentId === '');
    const hasDiamond = raw.some((c) => /diamond|dimond/i.test(c.name || ''));
    const combined = hasDiamond
      ? raw
      : [...raw, { id: 'diamond', name: 'Diamond', imageUrl: '/collection-img/cat-diamond.webp' }];
    return sortCategoriesByPriority(combined);
  }, [categories]);

  const subCats = useMemo(() => {
    if (activeCategory === 'all') return [];
    if (activeCategory === SILVER_CAT_ID) {
      return SILVER_GROUPS.map((g) => ({ id: g.id, name: g.name }));
    }
    return categories.filter((c) => c.parentId === activeCategory || c.parent_id === activeCategory);
  }, [categories, activeCategory]);

  const activeSilverGroup = useMemo(
    () => (activeCategory === SILVER_CAT_ID ? SILVER_GROUPS.find((g) => g.id === activeSubCategory) || null : null),
    [activeCategory, activeSubCategory]
  );

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const getEffectivePrice = (p: any) => {
    if (isFragranceProduct(p)) {
      return Number(getFragrancePricing(p)?.overallMinPrice ?? p.price ?? 0);
    }
    return Number(p.price || 0);
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (activeCategory !== 'all') {
      const childIds = categories
        .filter((c) => c.parentId === activeCategory || c.parent_id === activeCategory)
        .map((c) => c.id);

      list = list.filter((p) => {
        const pCat = p.categoryId || p.category_id || '';
        const pSub = p.subCategoryId || p.sub_category_id || '';
        const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];

        if (activeSubCategory) {
          const silverGroup = SILVER_GROUPS.find((g) => g.id === activeSubCategory);
          if (silverGroup) {
            const isInSilver =
              pCat === SILVER_CAT_ID ||
              childIds.includes(pCat) ||
              pCats.includes(SILVER_CAT_ID) ||
              childIds.some((cid) => pCats.includes(cid));
            if (!isInSilver) return false;

            const title = (p.title || '').toLowerCase();
            const desc = (p.description || '').toLowerCase();
            const gender = (p.gender || '').toLowerCase();

            // Check specific 2nd-level Silver item if selected
            if (activeSilverItem) {
              const subItem = silverGroup.items.find((it) => it.id === activeSilverItem);
              if (subItem) {
                const catMatch =
                  subItem.catIds?.includes(pCat) ||
                  subItem.catIds?.some((cid) => pCats.includes(cid));
                const kwMatch = subItem.keywords.some((kw) => title.includes(kw) || desc.includes(kw));
                if (!catMatch && !kwMatch) return false;
              }
            }

            if (silverGroup.id === 'silver-mens') {
              const isWomens = gender === 'women' || gender === 'female' || title.includes('women') || title.includes('female') || title.includes('ladies') || title.includes('bichiya') || title.includes('payal');
              const isArticle = title.includes('lota') || title.includes('glass') || title.includes('idol') || title.includes('ganesha');
              return !isWomens && !isArticle;
            }
            if (silverGroup.id === 'silver-womens') {
              const isMens = gender === 'men' || gender === 'male' || title.includes('men') || title.includes('gents');
              const isArticle = title.includes('lota') || title.includes('glass') || title.includes('idol') || title.includes('ganesha');
              return !isMens && !isArticle;
            }
            if (silverGroup.id === 'silver-kids') {
              const isKids = title.includes('kid') || title.includes('baby') || title.includes('child') || gender === 'kids';
              if (activeSilverItem) return true;
              return isKids || title.includes('bichiya') || title.includes('payal') || title.includes('kada');
            }
            if (silverGroup.id === 'silver-article') {
              const articleCats = ['iyystKUvf2p98aXqx16b', 'PyJCOwdqabXTqNGy3Viu'];
              const inArtCat = articleCats.includes(pCat) || articleCats.some((cid) => pCats.includes(cid));
              const artKeywords = ['lota', 'glass', 'utensil', 'ganesha', 'idol', 'murti', 'frame', 'thali', 'diya', 'pooja', 'kalash', 'coin', 'bowl'];
              return inArtCat || artKeywords.some((kw) => title.includes(kw) || desc.includes(kw));
            }
          }
          return (
            pCat === activeSubCategory ||
            pSub === activeSubCategory ||
            pCats.includes(activeSubCategory)
          );
        }
        return (
          pCat === activeCategory ||
          pSub === activeCategory ||
          childIds.includes(pCat) ||
          pCats.includes(activeCategory) ||
          childIds.some((cid) => pCats.includes(cid))
        );
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (catNameById.get(p.categoryId || p.category_id) || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'low') {
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === 'high') {
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }

    return list;
  }, [products, categories, activeCategory, activeSubCategory, activeSilverItem, searchQuery, sortBy, catNameById]);

  const activeTitle =
    activeCategory === 'all'
      ? 'All Products'
      : catNameById.get(activeCategory) || 'Collection';

  const handleCategorySelect = (catId: string) => {
    setActiveCategory(catId);
    setActiveSubCategory(null);
    setActiveSilverItem(null);
    setVisibleCount(24);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next);
  };

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleCount >= filteredProducts.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(filteredProducts.length, c + 24));
        }
      },
      { rootMargin: '400px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visibleCount, filteredProducts.length]);

  return (
    <div className="pb-16">
      {/* Breadcrumb */}
      <nav className="text-[13px] text-[#6b6b6b] py-4 px-5 max-w-[1280px] mx-auto">
        <Link to="/" className="hover:text-[#ff6900]">
          Home
        </Link>{' '}
        / <span className="text-[#0a0a0a] font-medium">{activeTitle}</span>
      </nav>

      {/* Collection Header */}
      <div className="max-w-[1280px] mx-auto mb-4 px-5">
        <h1 className="text-[clamp(28px,5vw,52px)] font-extrabold tracking-[-0.01em] text-[#0a0a0a]">
          {activeTitle}
        </h1>
        <p className="text-[#6b6b6b] mt-1.5 text-[15px]">
          {loading ? 'Loading collection...' : `${filteredProducts.length} products`}
          {searchQuery ? ` · matching “${searchQuery}”` : ''}
        </p>
      </div>

      {/* Big Category Scroller — Edge-to-Edge, Close & Big Like Home Page */}
      <div className="mb-6 flex flex-col gap-4">
        <div className="relative bg-[#e6e6e6]">
          <button
            type="button"
            onClick={() => scrollCats(-1)}
            aria-label="Scroll categories left"
            className="flex items-center justify-center absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#0a0a0a] shadow-md cursor-pointer border-0"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollCats(1)}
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
            className="flex gap-[2px] overflow-x-auto snap-x snap-mandatory no-scrollbar cursor-grab active:cursor-grabbing select-none"
          >
            <button
              type="button"
              onClick={() => {
                if (!dragState.current.moved) handleCategorySelect('all');
              }}
              className="group relative overflow-hidden w-[66vw] sm:w-[240px] md:w-[260px] lg:w-[280px] shrink-0 snap-start aspect-[4/5] bg-[#f5f5f5] cursor-pointer border-0 p-0 text-left select-none"
            >
              <div className="absolute inset-0">
                <ProgressiveImage
                  src="/collection-img/all-collection.webp"
                  lqipSrc="/collection-img/all-collection-lqip.webp"
                  alt="All Products"
                  className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
              {activeCategory === 'all' && (
                <span className="absolute top-3 left-3 z-10 bg-[#ff6900] text-white text-[10px] font-extrabold tracking-[0.12em] uppercase px-2.5 py-1 rounded-full">
                  Active
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 flex items-end justify-between gap-2">
                <span className="text-white font-bold text-[13px] sm:text-[15px] tracking-[0.08em] uppercase leading-snug drop-shadow">
                  All Products
                </span>
                <span className="text-white/85 text-[14px] group-hover:translate-x-1 transition-transform shrink-0">
                  →
                </span>
              </div>
            </button>

            {loadingCats && topLevelCats.length === 0
              ? [...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="w-[66vw] sm:w-[240px] md:w-[260px] lg:w-[280px] shrink-0 aspect-[4/5] animate-shimmer"
                  />
                ))
              : topLevelCats.map((cat) => {
              const isActive = activeCategory === cat.id;
              const { hq, lqip } = getCategoryDisplayImages(cat);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (!dragState.current.moved) handleCategorySelect(cat.id);
                  }}
                  className="group relative overflow-hidden w-[66vw] sm:w-[240px] md:w-[260px] lg:w-[280px] shrink-0 snap-start aspect-[4/5] bg-[#f5f5f5] cursor-pointer border-0 p-0 text-left select-none"
                >
                  <div className="absolute inset-0">
                    <ProgressiveImage
                      src={hq}
                      lqipSrc={lqip}
                      alt={cat.name}
                      className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
                  {isActive && (
                    <span className="absolute top-3 left-3 z-10 bg-[#ff6900] text-white text-[10px] font-extrabold tracking-[0.12em] uppercase px-2.5 py-1 rounded-full">
                      Active
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 flex items-end justify-between gap-2">
                    <span className="text-white font-bold text-[13px] sm:text-[15px] tracking-[0.08em] uppercase leading-snug drop-shadow">
                      {cat.name}
                    </span>
                    <span className="text-white/85 text-[14px] group-hover:translate-x-1 transition-transform shrink-0">
                      →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Scroll Indicator */}
        <div className="px-4 py-2 flex items-center gap-3 bg-white border-b border-[#e6e6e6]">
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

        <div className="max-w-[1440px] mx-auto w-full px-5 flex flex-col gap-3">

        {subCats.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { setActiveSubCategory(null); setActiveSilverItem(null); setVisibleCount(24); }}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border cursor-pointer ${
                !activeSubCategory
                  ? 'bg-[#c2410c] text-white border-[#c2410c]'
                  : 'bg-[#f5f5f5] text-[#0a0a0a] border-transparent hover:border-[#e6e6e6]'
              }`}
            >
              All {activeTitle}
            </button>
            {subCats.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => { setActiveSubCategory(sub.id); setActiveSilverItem(null); setVisibleCount(24); }}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border cursor-pointer ${
                  activeSubCategory === sub.id
                    ? 'bg-[#c2410c] text-white border-[#c2410c]'
                    : 'bg-[#f5f5f5] text-[#0a0a0a] border-transparent hover:border-[#e6e6e6]'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}

        {activeSilverGroup && (
          <div className="flex flex-wrap items-center gap-2 pl-2 border-l-2 border-[#c2410c]">
            <button
              type="button"
              onClick={() => { setActiveSilverItem(null); setVisibleCount(24); }}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold border cursor-pointer ${
                !activeSilverItem
                  ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                  : 'bg-white text-[#0a0a0a] border-[#e6e6e6] hover:border-[#0a0a0a]'
              }`}
            >
              All {activeSilverGroup.name}
            </button>
            {activeSilverGroup.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setActiveSilverItem(item.id); setVisibleCount(24); }}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold border cursor-pointer ${
                  activeSilverItem === item.id
                    ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                    : 'bg-white text-[#0a0a0a] border-[#e6e6e6] hover:border-[#0a0a0a]'
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <input
            type="text"
            aria-label="Filter products"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(24); }}
            placeholder="Filter products..."
            className="px-4 py-2 border border-[#e6e6e6] rounded-[8px] text-[13px] bg-white text-[#0a0a0a] outline-none focus:border-[#0a0a0a] w-full sm:w-[240px]"
          />

          <div className="flex items-center gap-2.5 text-[13px] text-[#525252] ml-auto">
            <label htmlFor="sortSelect" className="font-medium">Sort by</label>
            <select
              id="sortSelect"
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-[#e6e6e6] rounded-[8px] text-[13px] bg-white text-[#0a0a0a] outline-none"
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </div>
        </div>
      </div>

      {/* Product Grid — Close & Big */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-[2px] gap-y-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-[#f5f5f5] aspect-[4/5]" />
              <div className="px-3">
                <div className="h-4 bg-[#f5f5f5] mt-3 w-3/4 rounded" />
                <div className="h-3 bg-[#f5f5f5] mt-2 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="max-w-[1280px] mx-auto px-5 py-16 text-center text-[#6b6b6b]">
          No products found matching your selection.
          <br />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              handleCategorySelect('all');
            }}
            className="mt-4 text-[#ff6900] font-bold underline cursor-pointer bg-transparent border-0"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-[2px] gap-y-6">
            {filteredProducts.slice(0, visibleCount).map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                categoryName={prod.categoryName || catNameById.get(prod.categoryId || prod.category_id)}
              />
            ))}
          </div>
          {visibleCount < filteredProducts.length && (
            <div ref={loadMoreRef} className="flex justify-center pt-10 pb-4 px-5">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 24)}
                className="bg-[#0a0a0a] hover:bg-[#c2410c] text-white px-8 py-3.5 rounded-full text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer border-0 transition-colors"
              >
                Load More ({visibleCount} / {filteredProducts.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
