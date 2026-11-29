import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { db } from '../firebase/config';
import { collection, addDoc, deleteDoc, doc, onSnapshot, query, where, updateDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';

export interface CartItem {
  key: string;
  firestoreId?: string;
  productId: string;
  title: string;
  price: number;
  imageUrl: string;
  qty: number;
  size?: string | null;
  type?: string | null;
  category?: string;
  codPrice?: number;
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'key'>) => Promise<void>;
  updateQty: (key: string, delta: number) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  clearCart: () => Promise<void>;
  cartCount: number;
  cartTotal: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextType>({
  items: [],
  isOpen: false,
  openCart: () => {},
  closeCart: () => {},
  addItem: async () => {},
  updateQty: async () => {},
  removeItem: async () => {},
  clearCart: async () => {},
  cartCount: 0,
  cartTotal: 0,
  wishlist: [],
  toggleWishlist: () => {},
  showToast: () => {},
});

export const useCart = () => useContext(CartContext);

const LOCAL_CART_KEY = 'aaditya_aura_cart_v2';
const LOCAL_WISHLIST_KEY = 'aaditya_aura_wishlist_v2';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    window.clearTimeout((window as any).__auraToastTimer);
    (window as any).__auraToastTimer = window.setTimeout(() => {
      setToastVisible(false);
    }, 2200);
  }, []);

  // Persist guest cart to localStorage
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [items, user]);

  // Persist wishlist
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  // Sync with Firestore `carts` when user is logged in
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'carts'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped: CartItem[] = snap.docs.map((d) => {
          const data = d.data();
          const key = `${data.productId}|${data.type || ''}|${data.size || ''}`;
          return {
            key,
            firestoreId: d.id,
            productId: data.productId,
            title: data.productTitle || data.title || 'Product',
            price: Number(data.price || 0),
            imageUrl: data.imageUrl || '',
            qty: Number(data.quantity || 1),
            size: data.size || null,
            type: data.type || null,
            category: data.category || '',
            codPrice: data.codPrice,
          };
        });
        setItems(mapped);
      },
      (err) => {
        console.error('Cart sync error:', err);
      }
    );
    return () => unsub();
  }, [user]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const addItem = useCallback(
    async (newItem: Omit<CartItem, 'key'>) => {
      const key = `${newItem.productId}|${newItem.type || ''}|${newItem.size || ''}`;
      const existing = items.find((i) => i.key === key);

      if (user) {
        try {
          if (existing?.firestoreId) {
            await updateDoc(doc(db, 'carts', existing.firestoreId), {
              quantity: existing.qty + newItem.qty,
            });
          } else {
            await addDoc(collection(db, 'carts'), {
              userId: user.uid,
              userEmail: user.email || '',
              productId: newItem.productId,
              productTitle: newItem.title,
              price: newItem.price,
              imageUrl: newItem.imageUrl,
              quantity: newItem.qty,
              size: newItem.size || null,
              type: newItem.type || null,
              category: newItem.category || '',
              createdAt: new Date().toISOString(),
            });
          }
          showToast('Added to cart');
        } catch (err) {
          console.error('Error adding to Firestore cart:', err);
          showToast('Could not add to cart');
        }
      } else {
        setItems((prev) => {
          const ex = prev.find((i) => i.key === key);
          if (ex) {
            return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + newItem.qty } : i));
          }
          return [...prev, { ...newItem, key }];
        });
        showToast('Added to cart');
      }
    },
    [items, user, showToast]
  );

  const updateQty = useCallback(
    async (key: string, delta: number) => {
      const target = items.find((i) => i.key === key);
      if (!target) return;
      const nextQty = target.qty + delta;

      if (user && target.firestoreId) {
        try {
          if (nextQty <= 0) {
            await deleteDoc(doc(db, 'carts', target.firestoreId));
          } else {
            await updateDoc(doc(db, 'carts', target.firestoreId), { quantity: nextQty });
          }
        } catch (err) {
          console.error('Error updating cart qty:', err);
        }
      } else {
        setItems((prev) =>
          nextQty <= 0
            ? prev.filter((i) => i.key !== key)
            : prev.map((i) => (i.key === key ? { ...i, qty: nextQty } : i))
        );
      }
    },
    [items, user]
  );

  const removeItem = useCallback(
    async (key: string) => {
      const target = items.find((i) => i.key === key);
      if (user && target?.firestoreId) {
        try {
          await deleteDoc(doc(db, 'carts', target.firestoreId));
          showToast('Removed from cart');
        } catch (err) {
          console.error('Error removing cart item:', err);
        }
      } else {
        setItems((prev) => prev.filter((i) => i.key !== key));
        showToast('Removed from cart');
      }
    },
    [items, user, showToast]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      await Promise.all(
        items
          .filter((i) => i.firestoreId)
          .map((i) => deleteDoc(doc(db, 'carts', i.firestoreId!)))
      );
    }
    setItems([]);
    localStorage.removeItem(LOCAL_CART_KEY);
  }, [items, user]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const cartCount = items.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        cartCount,
        cartTotal,
        wishlist,
        toggleWishlist,
        showToast,
      }}
    >
      {children}
      <div className={`aura-toast ${toastVisible ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </CartContext.Provider>
  );
};
