import { useState, useEffect, useMemo, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Search, User, ShoppingBag, Menu, X } from 'lucide-react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import DriveImage from './DriveImage';
import { getPrimaryProductImage } from '../utils/productImageHelper';
import { isFragranceProduct, getFragrancePricing } from '../utils/fragranceHelpers';
import { mergeWithLocalProducts } from '../utils/featuredLocalProducts';

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function scoreProductMatch(prod: any, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const title = String(prod.title || '').toLowerCase();
  const desc = String(prod.description || '').toLowerCase();
  const meta = `${prod.material || ''} ${prod.hallmarkInfo || ''} ${prod.categoryName || ''}`.toLowerCase();

  let score = 0;
  if (title === q) score += 200;
  else if (title.includes(q)) score += 120;
  if (meta.includes(q)) score += 70;
  if (desc.includes(q)) score += 45;

  const qTokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const titleWords = title.split(/[^a-z0-9]+/).filter(Boolean);
  const allWords = `${title} ${meta} ${desc}`.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);

  for (const tok of qTokens) {
    if (titleWords.some((w) => w.startsWith(tok))) {
      score += 50;
      continue;
    }
    if (allWords.some((w) => w.includes(tok))) {
      score += 30;
      continue;
    }
    const maxDist = tok.length >= 5 ? 2 : 1;
    let bestFuzzy = 0;
    for (const w of allWords) {
      if (Math.abs(w.length - tok.length) > maxDist) continue;
      const d = editDistance(tok, w);
      if (d <= maxDist) {
        bestFuzzy = Math.max(bestFuzzy, titleWords.includes(w) ? 40 : 25 - d * 5);
      }
    }
    score += bestFuzzy;
  }
  return score;
}

export default function Navbar() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { cartCount, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [allProducts, setAllProducts] = useState<any[]>(() => {
    try {
      const cached =
        localStorage.getItem('aura_collections_prods_v1') ||
        localStorage.getItem('aura_home_prods_v1');
      return mergeWithLocalProducts(cached ? JSON.parse(cached) : []);
    } catch {
      return mergeWithLocalProducts([]);
    }
  });
  const [loadedAllProds, setLoadedAllProds] = useState(false);

  useEffect(() => {
    if (!searchOpen || loadedAllProds) return;
    let active = true;
    getDocs(collection(db, 'products'))
      .then((snap) => {
        if (!active) return;
        const list = mergeWithLocalProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setAllProducts(list);
        setLoadedAllProds(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [searchOpen, loadedAllProds]);

  const searchSuggestions = useMemo(() => {
    const q = searchTerm.trim();
    if (q.length < 2) return [];
    return allProducts
      .map((prod) => ({ prod, score: scoreProductMatch(prod, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.prod);
  }, [allProducts, searchTerm]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/collections?q=${encodeURIComponent(q)}` : '/collections');
  };

  const accountHref = user
    ? role === 'admin'
      ? '/admin/dashboard'
      : '/dashboard'
    : '/login';

  return (
    <header className="sticky top-0 z-[120] bg-white border-b border-[#e6e6e6]">
      <div className="flex items-center gap-3.5 px-5 py-4 max-w-[1440px] mx-auto">
        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Menu"
          className="lg:hidden bg-transparent border-0 text-[#0a0a0a] cursor-pointer p-0.5"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        {/* Logo */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 font-extrabold text-[17px] sm:text-[20px] tracking-[0.14em] text-[#0a0a0a] whitespace-nowrap"
        >
          <img
            src="/logo-gold.png"
            alt="Aaditya's Aura"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-contain shrink-0"
          />
          <span>AADITYA&apos;S AURA</span>
        </Link>

        {/* Desktop Menu — Single "Categories" link instead of individual categories */}
        <ul className="hidden lg:flex items-center gap-7 list-none ml-6">
          <li>
            <Link
              to="/"
              className="text-[14px] font-semibold text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
            >
              Home
            </Link>
          </li>
          <li>
            <Link
              to="/collections"
              className="text-[14px] font-semibold text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
            >
              Categories
            </Link>
          </li>
          <li>
            <Link
              to="/gallery"
              className="text-[14px] font-semibold text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
            >
              Gallery
            </Link>
          </li>
          <li>
            <Link
              to="/about"
              className="text-[14px] font-semibold text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
            >
              About
            </Link>
          </li>
          <li>
            <Link
              to="/contact"
              className="text-[14px] font-semibold text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
            >
              Contact
            </Link>
          </li>
        </ul>

        {/* Right Icons */}
        <div className="ml-auto flex items-center gap-4 text-[#0a0a0a]">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search"
            className="bg-transparent border-0 p-0 cursor-pointer hover:text-[#ff6900] transition-colors"
          >
            <Search className="w-[21px] h-[21px]" strokeWidth={2} />
          </button>

          <Link
            to={accountHref}
            aria-label={user ? 'Account' : 'Sign In'}
            title={user ? `Signed in as ${user.email || 'Member'}` : 'Sign In'}
            className="flex items-center gap-1.5 hover:text-[#ff6900] transition-colors"
          >
            <User className="w-[21px] h-[21px]" strokeWidth={2} />
            {user && (
              <span className="hidden sm:inline text-[12px] font-bold uppercase tracking-wider">
                {role === 'admin' ? 'Admin' : 'Account'}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Cart"
            className="relative bg-transparent border-0 text-[#0a0a0a] p-0 cursor-pointer hover:text-[#ff6900] transition-colors"
          >
            <ShoppingBag className="w-[21px] h-[21px]" strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2.5 bg-[#ff6900] text-white text-[11px] font-extrabold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Inline Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#e6e6e6] bg-[#f5f5f5] px-5 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[720px] mx-auto flex items-center gap-2.5"
          >
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search jewellery, attar, perfume..."
              autoFocus
              className="flex-1 bg-white border border-[#e6e6e6] rounded-full px-4 py-2.5 text-[14px] outline-none focus:border-[#0a0a0a]"
            />
            <button
              type="submit"
              className="bg-[#0a0a0a] hover:bg-[#ff6900] text-white px-5 py-2.5 rounded-full text-[13px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-2 text-[#6b6b6b] hover:text-[#0a0a0a] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </form>

          {searchTerm.trim().length >= 2 && (
            <div className="max-w-[720px] mx-auto mt-2.5 bg-white border border-[#e6e6e6] rounded-[14px] shadow-lg overflow-hidden">
              {searchSuggestions.length > 0 ? (
                <>
                  <div className="px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#6b6b6b] border-b border-[#f0ece6]">
                    Top Suggestions
                  </div>
                  <div className="divide-y divide-[#f0ece6]">
                    {searchSuggestions.map((prod) => {
                      const img = getPrimaryProductImage(prod);
                      const isFrag = isFragranceProduct(prod);
                      const fragPrice = isFrag ? getFragrancePricing(prod) : null;
                      const price = Number(fragPrice?.overallMinPrice ?? prod.price ?? 0);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setMobileOpen(false);
                            navigate(`/product/${prod.id}`);
                          }}
                          className="w-full flex items-center gap-3.5 px-4 py-2.5 hover:bg-[#faf8f4] text-left bg-transparent border-0 cursor-pointer transition-colors"
                        >
                          <div className="w-12 h-12 rounded-[8px] overflow-hidden bg-[#f8f6f2] shrink-0">
                            {img ? (
                              <DriveImage
                                src={img}
                                alt={prod.title || 'Product'}
                                className="w-full h-full object-cover object-center"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#6b6b6b]">
                                AA
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[14px] font-bold text-[#0a0a0a] truncate">
                              {prod.title}
                            </div>
                            <div className="text-[12px] text-[#6b6b6b] truncate">
                              {prod.material || prod.hallmarkInfo || prod.categoryName || 'Signature Collection'}
                            </div>
                          </div>
                          <div className="text-[13px] font-extrabold text-[#0a0a0a] shrink-0">
                            {prod.priceOnRequest
                              ? 'Discover Price'
                              : price > 0
                              ? `₹${price.toLocaleString('en-IN')}`
                              : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const q = searchTerm.trim();
                      setSearchOpen(false);
                      setMobileOpen(false);
                      navigate(`/collections?q=${encodeURIComponent(q)}`);
                    }}
                    className="w-full px-4 py-2.5 text-center text-[12px] font-bold uppercase tracking-[0.08em] text-[#ff6900] hover:bg-[#faf8f4] bg-[#fcfbf9] border-t border-[#f0ece6] border-x-0 border-b-0 cursor-pointer"
                  >
                    View all results for &ldquo;{searchTerm.trim()}&rdquo; →
                  </button>
                </>
              ) : (
                <div className="px-4 py-3.5 text-[13px] text-[#6b6b6b] text-center">
                  No matching products found. Try searching perfume, ring, payal, or limited edition.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile Menu — Clean single "Categories" link */}
      {mobileOpen && (
        <div className="lg:hidden flex flex-col border-t border-[#e6e6e6] bg-white">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-semibold text-[#0a0a0a] border-b border-[#e6e6e6] hover:text-[#ff6900]"
          >
            Home
          </Link>
          <Link
            to="/collections"
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-semibold text-[#0a0a0a] border-b border-[#e6e6e6] hover:text-[#ff6900]"
          >
            Categories
          </Link>
          <Link
            to="/gallery"
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-semibold text-[#0a0a0a] border-b border-[#e6e6e6] hover:text-[#ff6900]"
          >
            Gallery
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-semibold text-[#0a0a0a] border-b border-[#e6e6e6] hover:text-[#ff6900]"
          >
            About
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-semibold text-[#0a0a0a] border-b border-[#e6e6e6] hover:text-[#ff6900]"
          >
            Contact
          </Link>
          <Link
            to={accountHref}
            onClick={() => setMobileOpen(false)}
            className="px-5 py-3.5 font-bold text-[#ff6900] hover:opacity-80"
          >
            {user ? (role === 'admin' ? 'Admin Dashboard' : 'My Account') : 'Sign In / Register'}
          </Link>
        </div>
      )}
    </header>
  );
}
