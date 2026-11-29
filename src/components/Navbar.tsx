import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Search, User, ShoppingBag, Menu, X } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { cartCount, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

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
            src="/logo.png"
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
