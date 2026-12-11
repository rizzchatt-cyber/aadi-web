import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';

export default function Footer() {
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'categories'), (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCategories(all.filter((c: any) => !c.parentId || c.parentId === '').slice(0, 4));
    });
    return () => unsub();
  }, []);

  return (
    <footer className="bg-[#0f0f0f] text-[#cfcfcf] px-5 pt-14 pb-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-[1100px] mx-auto">
        <div>
          <h2 className="text-white text-[13px] font-bold tracking-[0.08em] uppercase mb-3.5">
            Shop
          </h2>
          <ul className="list-none space-y-2.5 text-[14px]">
            <li>
              <Link to="/collections" className="hover:text-white transition-colors">
                All Products
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/collections?category=${encodeURIComponent(cat.id)}`}
                  className="hover:text-white transition-colors"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-white text-[13px] font-bold tracking-[0.08em] uppercase mb-3.5">
            Explore
          </h2>
          <ul className="list-none space-y-2.5 text-[14px]">
            <li>
              <a href="/SignatureCollection/index.html" className="hover:text-white transition-colors">
                Signature Collection
              </a>
            </li>
            <li>
              <a href="/LimitedEdition/index.html" className="hover:text-white transition-colors">
                Limited Edition
              </a>
            </li>
            <li>
              <Link to="/collections" className="hover:text-white transition-colors">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="hover:text-white transition-colors">
                Lookbook &amp; Gallery
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                Our Craft
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-white text-[13px] font-bold tracking-[0.08em] uppercase mb-3.5">
            Support
          </h2>
          <ul className="list-none space-y-2.5 text-[14px]">
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="hover:text-white transition-colors">
                Track Orders
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition-colors">
                Account &amp; Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-white text-[13px] font-bold tracking-[0.08em] uppercase mb-3.5">
            Company
          </h2>
          <ul className="list-none space-y-2.5 text-[14px]">
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About Aaditya&apos;s Aura
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Store &amp; Inquiries
              </Link>
            </li>
            <li>
              <Link to="/admin/login" className="hover:text-white transition-colors">
                Admin Portal
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#2a2a2a] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#888888] max-w-[1100px] mx-auto">
        <div className="flex items-center gap-2.5">
          <img src="/logo-gold.png" alt="Aaditya's Aura" className="w-7 h-7 rounded-full object-contain bg-white/10 p-0.5" />
          <span className="font-bold tracking-[0.12em] text-white text-[12px] uppercase">Aaditya&apos;s Aura</span>
        </div>
        <div>
          &copy; {new Date().getFullYear()} Aaditya&apos;s Aura — Pure Luxury Jewellery, Attar &amp; Perfume. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
