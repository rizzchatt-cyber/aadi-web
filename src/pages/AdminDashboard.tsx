import { LazyImage } from '../components/LazyImage';
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
    LayoutDashboard,
    ShoppingBag,
    Image as ImageIcon,
    LogOut,
    Save,
    Trash2,
    Plus,
    ChevronRight,
    ChevronDown,
    Search,
    Grid,
    Upload,
    X,
    Filter,
    Edit3,
    ShoppingCart,
    CheckSquare,
    Square,
    Copy,
    Check,
    Bell,
    BellRing,
    BellOff,
    Volume2,
    AlertTriangle,
    CheckCircle2,
    Clock,
    CreditCard,
    Coins,
    Sparkles,
    Eye,
    TrendingUp,
    Printer,
    ArrowUpDown,
    Phone,
    Truck,
    Package,
    Star
} from 'lucide-react';
import { db, auth } from '../firebase/config';

import {
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    updateDoc,
    where,
    setDoc
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import DriveImage from '../components/DriveImage';
import { getPrimaryProductImage } from '../utils/productImageHelper';
import HLSVideo from '../components/HLSVideo';
import { checkoutWithRazorpay } from '../utils/razorpay';
import OrderDetailsModal from '../components/OrderDetailsModal';
import { parseOrderItem, getOrderStatusMeta, formatSafeDate, formatSafeOrderId, formatSafeCurrency } from '../utils/orderItemHelpers';
import { syncSilverAndGiftingInFirestore } from '../utils/silverCategorySync';

export default function AdminDashboard() {
    const navigate = useNavigate();

    const isHLS = (url: string) => url.toLowerCase().includes('.m3u8');

    const formatImageUrl = (url: string, isVideo: boolean = false) => {
        if (!url) return '';
        try {
            const urlObj = new URL(url);
            let fileId: string | null = null;

            if (urlObj.hostname === 'lh3.googleusercontent.com' && urlObj.pathname.startsWith('/d/')) {
                const raw = urlObj.pathname.replace('/d/', '');
                fileId = raw.split('=')[0];
            }
            else if (urlObj.searchParams.has('id')) {
                fileId = urlObj.searchParams.get('id');
            }
            else if (urlObj.pathname.includes('/file/d/')) {
                const parts = urlObj.pathname.split('/');
                const dIndex = parts.indexOf('d');
                if (dIndex !== -1 && parts.length > dIndex + 1) {
                    fileId = parts[dIndex + 1];
                }
            }

            if (fileId) {
                if (isVideo) {
                    return `https://drive.google.com/uc?export=download&id=${fileId}`;
                }
                return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
            }
        } catch (e) {
            // Ignore invalid URLs
        }
        return url;
    };

    const { logout, user, role } = useAuth();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [bestSellersOnly, setBestSellersOnly] = useState(false);
    const [productCatFilter, setProductCatFilter] = useState('all');

    const handleToggleBestSeller = async (product: any) => {
        try {
            await updateDoc(doc(db, 'products', product.id), {
                isBestSeller: !product.isBestSeller,
            });
        } catch (err) {
            console.error('Error toggling best seller:', err);
            alert('Failed to update Best Seller status.');
        }
    };
    const [loading, setLoading] = useState(false);

    // Test Payment States
    const [testAmount, setTestAmount] = useState('1');
    const [testDescription, setTestDescription] = useState('Admin Gateway Test');



    // Data states
    const [products, setProducts] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [banners, setBanners] = useState<any[]>([]);
    const [carts, setCarts] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [stats, setStats] = useState({ products: 0, categories: 0, banners: 0, carts: 0, orders: 0 });
    const [searchQuery, setSearchQuery] = useState('');

    // Orders Filtering, Searching, & Notification States
    const [orderSearchQuery, setOrderSearchQuery] = useState('');
    const [orderFilter, setOrderFilter] = useState('all');
    const [orderSort, setOrderSort] = useState<'newest' | 'oldest' | 'amount_high' | 'amount_low'>('newest');
    const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<any | null>(null);
    const [notifications, setNotifications] = useState<{ id: string; orderId: string; message: string }[]>([]);
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
        typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
    );
    const prevOrderIdsRef = useRef<string[]>([]);
    const isInitialLoadRef = useRef(true);

    const handleRequestNotificationPermission = async () => {
        if (!('Notification' in window)) {
            alert('Desktop notifications are not supported by your browser.');
            return;
        }
        try {
            const permission = await Notification.requestPermission();
            setNotificationPermission(permission);
            if (permission === 'granted') {
                playChime();
                showOrderNotification('permission-granted', 'Desktop notifications enabled! You will be alerted when new orders arrive.');
                new Notification('🔔 Notifications Enabled!', {
                    body: 'You will now receive real-time desktop alerts whenever a new order is placed.',
                    icon: '/favicon.ico'
                });
            } else if (permission === 'denied') {
                alert('Notification permission was blocked. Please unblock notifications in your browser location/site settings.');
            }
        } catch (err) {
            console.error('Error requesting notification permission:', err);
        }
    };

    const handleTestNotification = () => {
        playChime();
        showOrderNotification('test-order-alert', 'Test Order Notification: Audio chime & desktop alert working!');
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('🛒 Test Order Alert!', {
                body: 'New Order from Demo Customer for "Aaditya Royal Attar" (₹1,999)',
                icon: '/favicon.ico'
            });
        }
    };

    const playChime = () => {
        try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            
            // Pleasant chime synth
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
            gain1.gain.setValueAtTime(0.1, ctx.currentTime);
            gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start();
            osc1.stop(ctx.currentTime + 0.4);
            
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
            gain2.gain.setValueAtTime(0, ctx.currentTime);
            gain2.gain.setValueAtTime(0.1, ctx.currentTime + 0.12);
            gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start(ctx.currentTime + 0.12);
            osc2.stop(ctx.currentTime + 0.6);
        } catch (err) {
            console.warn("Audio chime blocked or unsupported:", err);
        }
    };

    const showOrderNotification = (orderId: string, message: string) => {
        const id = Math.random().toString(36).substring(7);
        setNotifications(prev => [...prev, { id, orderId, message }]);
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 8000);
    };

    const orderCounts = {
        all: orders.length,
        cod_pending: orders.filter(o => (o.status || 'paid') === 'cod_pending').length,
        upi_pending: orders.filter(o => o.status === 'upi_pending').length,
        paid: orders.filter(o => (o.status || 'paid') === 'paid').length,
        approved: orders.filter(o => o.status === 'approved').length,
        shipped: orders.filter(o => o.status === 'shipped').length,
        completed: orders.filter(o => o.status === 'completed').length,
        rejected: orders.filter(o => o.status === 'rejected').length,
        cancelled: orders.filter(o => o.status === 'cancelled').length,
    };

    const totalRevenue = orders
        .filter(o => ['paid', 'approved', 'shipped', 'completed'].includes(o.status || 'paid'))
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    const filteredOrders = orders.filter(order => {
        const queryStr = orderSearchQuery.toLowerCase().trim();
        const matchesFilter = orderFilter === 'all' || (order.status || 'paid') === orderFilter;
        if (!queryStr) {
            return matchesFilter;
        }

        const itemsMatch = Array.isArray(order.items) && order.items.some((it: any) => {
            const raw = (it.productTitle || it.title || '').toLowerCase();
            const type = (it.type || it.selectedVariant?.type || '').toLowerCase();
            const size = (it.size || it.selectedVariant?.size || '').toLowerCase();
            return raw.includes(queryStr) || type.includes(queryStr) || size.includes(queryStr);
        });

        const addressMatch = order.shippingAddress && (
            (order.shippingAddress.fullName || '').toLowerCase().includes(queryStr) ||
            (order.shippingAddress.addressLine1 || '').toLowerCase().includes(queryStr) ||
            (order.shippingAddress.city || '').toLowerCase().includes(queryStr) ||
            (order.shippingAddress.state || '').toLowerCase().includes(queryStr) ||
            (order.shippingAddress.pinCode || '').toLowerCase().includes(queryStr)
        );

        const matchesSearch = 
            (order.id || '').toLowerCase().includes(queryStr) ||
            (order.userName || '').toLowerCase().includes(queryStr) ||
            (order.userEmail || '').toLowerCase().includes(queryStr) ||
            (order.userPhone || '').toLowerCase().includes(queryStr) ||
            (order.paymentId || '').toLowerCase().includes(queryStr) ||
            (order.courierPartner || '').toLowerCase().includes(queryStr) ||
            (order.trackingNumber || '').toLowerCase().includes(queryStr) ||
            itemsMatch ||
            addressMatch;
            
        return matchesSearch && matchesFilter;
    });

    const getOrderTime = (val: any): number => {
        if (!val) return 0;
        if (typeof val?.toMillis === 'function') return val.toMillis();
        if (typeof val?.toDate === 'function') return val.toDate().getTime();
        if (typeof val?.seconds === 'number') return val.seconds * 1000;
        const t = new Date(val).getTime();
        return isNaN(t) ? 0 : t;
    };

    const sortedOrders = [...filteredOrders].sort((a, b) => {
        if (orderSort === 'oldest') {
            return getOrderTime(a.createdAt) - getOrderTime(b.createdAt);
        }
        if (orderSort === 'amount_high') {
            return (Number(b.totalAmount) || 0) - (Number(a.totalAmount) || 0);
        }
        if (orderSort === 'amount_low') {
            return (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0);
        }
        return getOrderTime(b.createdAt) - getOrderTime(a.createdAt);
    });

    // UI States
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);
    const [bulkUpdateType, setBulkUpdateType] = useState('category');
    const [bulkUpdateValue, setBulkUpdateValue] = useState('');
    const [copyUrlsSuccess, setCopyUrlsSuccess] = useState(false);

    // Form States
    const [newCategory, setNewCategory] = useState({ name: '', slug: '', imageUrl: '', parentId: '' });
    const [editingCategory, setEditingCategory] = useState<any>(null);
    const [newBanner, setNewBanner] = useState({ title: '', description: '', position: 'home', imageUrl: '', mobileImageUrl: '', mediaType: 'image', mobileMediaType: 'image', ctaLink: '/collections', displayMode: 'top', objectFit: 'cover', mobileObjectFit: 'cover', hideHeroText: false, heroTextColor: 'white', borderRadius: '0', aspectRatio: '21/9', mobileAspectRatio: '9/16' });
    const [editingBanner, setEditingBanner] = useState<any>(null);
    const [productImages, setProductImages] = useState<string[]>([]);
    const [newImgUrl, setNewImgUrl] = useState('');
    const [selectedCategoryIdsForm, setSelectedCategoryIdsForm] = useState<string[]>([]);
    const [expandedCategoryIds, setExpandedCategoryIds] = useState<Record<string, boolean>>({});
    const [isSyncingSilverCats, setIsSyncingSilverCats] = useState(false);
    const hasAutoSyncedSilverRef = useRef(false);

    const toggleCategoryExpand = (id: string) => {
        setExpandedCategoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const getCategoryProductCount = (catId: string): number => {
        const directChildren = categories.filter((c) => c.parentId === catId).map((c) => c.id);
        const grandChildren = categories
            .filter((c) => directChildren.includes(c.parentId || ''))
            .map((c) => c.id);
        const allIds = new Set([catId, ...directChildren, ...grandChildren]);
        return products.filter((p) => {
            const pCat = p.categoryId || p.category_id || '';
            const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
            return allIds.has(pCat) || pCats.some((id) => allIds.has(id));
        }).length;
    };

    useEffect(() => {
        if (hasAutoSyncedSilverRef.current) return;
        if (categories.length === 0 || products.length === 0) return;
        const hasSilverTree = categories.some((c) => c.id === 'silver-mens');
        if (!hasSilverTree) {
            hasAutoSyncedSilverRef.current = true;
            setIsSyncingSilverCats(true);
            syncSilverAndGiftingInFirestore(db, categories, products)
                .catch((err) => console.error('Auto-sync Silver categories error:', err))
                .finally(() => setIsSyncingSilverCats(false));
        } else {
            hasAutoSyncedSilverRef.current = true;
        }
    }, [categories, products]);

    // Auto-sync AURA redeem count on Limited Edition product from actual orders
    useEffect(() => {
        if (orders.length === 0 || products.length === 0) return;
        const limitedProd = products.find((p) => p.id === 'FzuHzrqhOZOWaMs72hgY');
        if (!limitedProd) return;
        const actualAuraCount = orders.filter(
            (o) => String(o.promoCode || '').toUpperCase() === 'AURA'
        ).length;
        const storedCount = Number(limitedProd.auraRedeemCount || 0);
        if (actualAuraCount !== storedCount) {
            updateDoc(doc(db, 'products', 'FzuHzrqhOZOWaMs72hgY'), {
                auraRedeemCount: actualAuraCount,
            }).catch((err) => console.warn('AURA count sync skipped:', err));
        }
    }, [orders, products]);

    const handleSyncSilverAndGifting = async () => {
        if (isSyncingSilverCats) return;
        setIsSyncingSilverCats(true);
        try {
            const res = await syncSilverAndGiftingInFirestore(db, categories, products);
            alert(`Synced ${res.categoriesUpdated} categories and updated ${res.productsUpdated} products in Firestore!`);
        } catch (err: any) {
            console.error('Sync Silver & Gifting error:', err);
            alert(`Failed to sync: ${err.message}`);
        } finally {
            setIsSyncingSilverCats(false);
        }
    };
    const [announcement, setAnnouncement] = useState({ show: false, text: '', showTimer: false, endDate: '' });
    
    const cleanFirestoreData = (obj: any): any => {
        if (obj === null || obj === undefined) return null;
        if (Array.isArray(obj)) return obj.map(cleanFirestoreData);
        if (typeof obj === 'object') {
            const cleaned: any = {};
            for (const [key, value] of Object.entries(obj)) {
                if (value !== undefined) {
                    cleaned[key] = cleanFirestoreData(value);
                }
            }
            return cleaned;
        }
        return obj;
    };

    // Fragrance Options State (Attar & Perfume prices & toggles)
    const defaultFragranceState = {
        enabled: true,
        attar: {
            enabled: true,
            '3ml': { enabled: true, price: 199, mrp: 399 },
            '6ml': { enabled: true, price: 349, mrp: 599 },
            '12ml': { enabled: true, price: 549, mrp: 849 }
        },
        perfume: {
            enabled: true,
            '10-15ml': { enabled: true, price: 299, mrp: 499 },
            '20-25ml': { enabled: true, price: 399, mrp: 699 },
            '30ml': { enabled: true, price: 549, mrp: 849 },
            '50-60ml': { enabled: true, price: 799, mrp: 1199 },
            '100ml': { enabled: true, price: 1499, mrp: 2199 }
        }
    };
    const [fragranceOptions, setFragranceOptions] = useState<any>(defaultFragranceState);

    // Category-wide Fragrance Manager State
    const [selectedCategoryForFragrance, setSelectedCategoryForFragrance] = useState<string>('');
    const [categoryFragranceOptions, setCategoryFragranceOptions] = useState<any>({
        enabled: true,
        attar: {
            enabled: true,
            '3ml': { enabled: true, price: 199, mrp: 399 },
            '6ml': { enabled: true, price: 349, mrp: 599 },
            '12ml': { enabled: true, price: 549, mrp: 849 }
        },
        perfume: {
            enabled: true,
            '10-15ml': { enabled: true, price: 299, mrp: 499 },
            '20-25ml': { enabled: true, price: 399, mrp: 699 },
            '30ml': { enabled: true, price: 549, mrp: 849 },
            '50-60ml': { enabled: true, price: 799, mrp: 1199 },
            '100ml': { enabled: true, price: 1499, mrp: 2199 }
        }
    });
    const [isCategoryFragranceModalOpen, setIsCategoryFragranceModalOpen] = useState(false);

    // Global Store-Wide Fragrance Master State
    const [globalFragranceOptions, setGlobalFragranceOptions] = useState<any>({
        enabled: true,
        attar: {
            enabled: true,
            '3ml': { enabled: true, price: 199, mrp: 399 },
            '6ml': { enabled: true, price: 349, mrp: 599 },
            '12ml': { enabled: true, price: 549, mrp: 849 }
        },
        perfume: {
            enabled: true,
            '10-15ml': { enabled: true, price: 299, mrp: 499 },
            '20-25ml': { enabled: true, price: 399, mrp: 699 },
            '30ml': { enabled: true, price: 549, mrp: 849 },
            '50-60ml': { enabled: true, price: 799, mrp: 1199 },
            '100ml': { enabled: true, price: 1499, mrp: 2199 }
        }
    });
    const [isGlobalFragranceModalOpen, setIsGlobalFragranceModalOpen] = useState(false);

    useEffect(() => {
        const unsubAnnouncement = onSnapshot(doc(db, 'settings', 'announcement'), (snap) => {
            if (snap.exists()) setAnnouncement(snap.data() as any);
        });
        const unsubGlobalFragrance = onSnapshot(doc(db, 'settings', 'globalFragranceOptions'), (snap) => {
            if (snap.exists()) setGlobalFragranceOptions(snap.data());
        });
        return () => {
            unsubAnnouncement();
            unsubGlobalFragrance();
        };
    }, []);

    const getStartingPrice = (prod: any) => {
        if (!prod) return 199;
        const opts = prod.fragranceOptions || {};
        const attarPrices = [
            opts.attar?.['3ml']?.price,
            opts.attar?.['6ml']?.price,
            opts.attar?.['12ml']?.price,
            opts.attar?.['9ml']?.price,
        ].filter((p: any) => p && typeof p === 'number' && p > 0);
        const perfumePrices = [
            opts.perfume?.['10-15ml']?.price,
            opts.perfume?.['20-25ml']?.price,
            opts.perfume?.['50-60ml']?.price,
            opts.perfume?.['30ml']?.price,
            opts.perfume?.['60ml']?.price,
            opts.perfume?.['100ml']?.price,
            opts.perfume?.['50ml']?.price,
        ].filter((p: any) => p && typeof p === 'number' && p > 0);
        const allPrices = [...attarPrices, ...perfumePrices];
        if (allPrices.length > 0) return Math.min(...allPrices);
        return 249;
    };

    // Auto-sync: untick priceOnRequest for all fragrance products in Firestore
    useEffect(() => {
        if (products.length > 0) {
            const productsToFix = products.filter(p => {
                if (p.priceOnRequest !== true) return false;
                const text = `${p.title || ''} ${p.material || ''} ${p.description || ''}`.toLowerCase();
                const isFragranceMatch = text.includes('perfume') || text.includes('attar') || text.includes('fragrance');
                const isOptionEnabled = p.fragranceOptions?.enabled === true;
                return isFragranceMatch || isOptionEnabled;
            });

            if (productsToFix.length > 0) {
                productsToFix.forEach(async (prod) => {
                    try {
                        await updateDoc(doc(db, "products", prod.id), {
                            priceOnRequest: false,
                            updatedAt: new Date().toISOString()
                        });
                    } catch (e) {
                        console.error("Auto-sync priceOnRequest error:", e);
                    }
                });
            }
        }
    }, [products]);

    const handleSaveAnnouncement = async () => {
        setLoading(true);
        try {
            await setDoc(doc(db, 'settings', 'announcement'), {
                ...announcement,
                updatedAt: new Date().toISOString()
            });
            alert('Store announcement updated!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRunTestPayment = () => {
        const amountNum = parseFloat(testAmount);
        if (isNaN(amountNum) || amountNum <= 0) {
            alert("Please enter a valid amount.");
            return;
        }

        checkoutWithRazorpay({
            amount: amountNum,
            description: testDescription || "Admin Gateway Test",
            userName: "Admin Tester",
            userEmail: user?.email || "admin@example.com",
            onSuccess: (paymentId) => {
                alert(`Test Payment Successful! Transaction ID: ${paymentId}`);
            },
            onDismiss: () => {
                alert("Test Payment Dismissed.");
            }
        });
    };

    // Sync productImages and fragranceOptions when editingProduct changes
    useEffect(() => {
        if (editingProduct) {
            setProductImages(editingProduct.images || []);
            setSelectedCategoryIdsForm(editingProduct.category_ids || (editingProduct.category_id ? [editingProduct.category_id] : []));
            if (editingProduct.fragranceOptions) {
                setFragranceOptions(editingProduct.fragranceOptions);
            } else {
                setFragranceOptions(defaultFragranceState);
            }
        } else {
            setProductImages([]);
            setSelectedCategoryIdsForm([]);
            setFragranceOptions(defaultFragranceState);
        }
    }, [editingProduct]);

    useEffect(() => {
        if (editingCategory) {
            setNewCategory({
                name: editingCategory.name || '',
                slug: editingCategory.slug || '',
                imageUrl: editingCategory.imageUrl || '',
                parentId: editingCategory.parentId || ''
            });
        } else {
            setNewCategory({ name: '', slug: '', imageUrl: '', parentId: '' });
        }
    }, [editingCategory]);

    // Protect Route
    useEffect(() => {
        if (!user || role !== 'admin') {
            navigate('/login');
        }
    }, [user, role, navigate]);

    // Real-time Listeners
    useEffect(() => {
        if (!user) return;

        const unsubProducts = onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (snap) => {
            const prods = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProducts(prods);
            setStats(prev => ({ ...prev, products: prods.length }));
        });

        const unsubCategories = onSnapshot(collection(db, "categories"), (snap) => {
            const cats = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCategories(cats);
            setStats(prev => ({ ...prev, categories: cats.length }));
        });

        const unsubBanners = onSnapshot(collection(db, "banners"), (snap) => {
            const bans = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setBanners(bans);
            setStats(prev => ({ ...prev, banners: bans.length }));
        });

        const unsubCarts = onSnapshot(query(collection(db, "carts"), orderBy("createdAt", "desc")), (snap) => {
            const cartList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCarts(cartList);
            setStats(prev => ({ ...prev, carts: cartList.length }));
        });

        const unsubOrders = onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc")), (snap) => {
            const orderList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
            
            // Check for new orders to trigger notifications
            if (!isInitialLoadRef.current) {
                const prevIds = prevOrderIdsRef.current;
                const newOrders = orderList.filter(o => !prevIds.includes(o.id));
                if (newOrders.length > 0) {
                    playChime();
                    newOrders.forEach(newOrder => {
                        const itemTitle = newOrder.items?.[0]?.productTitle || 'exquisite piece';
                        const amountStr = newOrder.totalAmount ? ` (₹${newOrder.totalAmount.toLocaleString()})` : '';
                        const message = `New Order from ${newOrder.userName || 'Customer'} for "${itemTitle}"${amountStr}!`;
                        
                        showOrderNotification(newOrder.id, message);

                        if ('Notification' in window && Notification.permission === 'granted') {
                            try {
                                new Notification('🛍️ New Order Received!', {
                                    body: `${newOrder.userName || 'Customer'} placed an order for "${itemTitle}"${amountStr}.`,
                                    icon: '/favicon.ico',
                                    tag: newOrder.id
                                });
                            } catch (e) {
                                console.error('Failed to trigger desktop notification:', e);
                            }
                        }
                    });
                }
            } else {
                isInitialLoadRef.current = false;
            }
            
            prevOrderIdsRef.current = orderList.map(o => o.id);
            setOrders(orderList);
            setStats(prev => ({ ...prev, orders: orderList.length }));
        });

        return () => {
            unsubProducts();
            unsubCategories();
            unsubBanners();
            unsubCarts();
            unsubOrders();
        };
    }, [user]);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    // --- Product Handlers ---
    const handleAddProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const formData = new FormData(e.currentTarget as HTMLFormElement);
            const title = formData.get('title') as string;
            const price = Number(formData.get('price'));
            const discount = Number(formData.get('discount') || 0);
            const category_id = selectedCategoryIdsForm.length > 0 ? selectedCategoryIdsForm[0] : '';
            const category_ids = selectedCategoryIdsForm;
            const description = formData.get('description') as string;
            const gender = formData.get('gender') as string;
            const weight = formData.get('weight') as string;
            const material = formData.get('material') as string;
            const hallmarkInfo = formData.get('hallmarkInfo') as string;
            const deliveryInfo = formData.get('deliveryInfo') as string;
            const rating = Number(formData.get('rating') || 0);
            const reviewCount = Number(formData.get('reviewCount') || 0);
            const isFragrance = (title || '').toLowerCase().includes('perfume') ||
                (title || '').toLowerCase().includes('attar') ||
                (material || '').toLowerCase().includes('perfume') ||
                (material || '').toLowerCase().includes('attar') ||
                selectedCategoryIdsForm.some(id => {
                    const c = categories.find(cat => cat.id === id);
                    const name = (c?.name || '').toLowerCase();
                    return name.includes('attar') || name.includes('perfume') || name.includes('unisex') || name.includes('traditional');
                });

            const showRating = formData.get('showRating') === 'on';
            const priceOnRequest = isFragrance ? false : (formData.get('priceOnRequest') === 'on');
            const codAvailable = formData.get('codAvailable') === 'on';
            const codPriceVal = Number(formData.get('codPrice'));
            const codPrice = (!isNaN(codPriceVal) && codPriceVal > 0) ? codPriceVal : undefined;

            const rawProductData = {
                title: title || '',
                price: isNaN(price) ? 0 : price,
                codPrice: codPrice !== undefined ? codPrice : null,
                discount: isNaN(discount) ? 0 : discount,
                category_id: category_id || '',
                category_ids: category_ids || [],
                description: description || '',
                gender: gender || 'unisex',
                weight: weight || '',
                material: material || '',
                hallmarkInfo: hallmarkInfo || '',
                deliveryInfo: deliveryInfo || '',
                rating: isNaN(rating) ? 0 : rating,
                reviewCount: isNaN(reviewCount) ? 0 : reviewCount,
                showRating,
                priceOnRequest,
                codAvailable,
                fragranceOptions: fragranceOptions || defaultFragranceState,
                images: productImages.filter(url => url && url.trim() !== ''),
                updatedAt: new Date().toISOString()
            };

            const productData = cleanFirestoreData(rawProductData);

            if (editingProduct?.id) {
                await updateDoc(doc(db, "products", editingProduct.id), productData);
                alert('Product updated!');
            } else {
                await addDoc(collection(db, "products"), {
                    ...productData,
                    createdAt: new Date().toISOString()
                });
                alert('Product published!');
            }

            setEditingProduct(null);
        } catch (err: any) {
            console.error("Error saving product:", err);
            alert(`Error saving product: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    // --- Category Fragrance Bulk Update Handler ---
    const handleApplyCategoryFragranceOptions = async () => {
        if (!selectedCategoryForFragrance) {
            alert('Please select a category first.');
            return;
        }
        const targetCat = categories.find(c => c.id === selectedCategoryForFragrance);
        if (!targetCat) return;

        if (!window.confirm(`Apply fragrance options & prices to ALL products in category "${targetCat.name}"?`)) return;

        setLoading(true);
        try {
            const childIds = categories.filter(c => c.parentId === selectedCategoryForFragrance).map(c => c.id);
            const targetCatIds = [selectedCategoryForFragrance, ...childIds];

            const matchingProducts = products.filter(p => {
                const pCats = p.category_ids || (p.category_id ? [p.category_id] : []);
                return pCats.some((id: string) => targetCatIds.includes(id));
            });

            if (matchingProducts.length === 0) {
                alert(`No products found in category "${targetCat.name}".`);
                setLoading(false);
                return;
            }

            const cleanedOptions = cleanFirestoreData(categoryFragranceOptions);

            for (const prod of matchingProducts) {
                await updateDoc(doc(db, "products", prod.id), {
                    fragranceOptions: cleanedOptions,
                    priceOnRequest: false,
                    updatedAt: new Date().toISOString()
                });
            }

            alert(`Successfully updated fragrance options & prices for ${matchingProducts.length} products in "${targetCat.name}"!`);
            setIsCategoryFragranceModalOpen(false);
        } catch (err: any) {
            console.error("Error updating category fragrance options:", err);
            alert(`Error updating category: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    // --- Global Store-Wide Fragrance Master Update Handler ---
    const handleApplyGlobalFragranceOptions = async () => {
        if (!window.confirm("Update fragrance variant prices store-wide for ALL perfumes and attars across the ENTIRE store?")) return;

        setLoading(true);
        try {
            const cleanedOptions = cleanFirestoreData(globalFragranceOptions);

            // 1. Save to settings doc
            await setDoc(doc(db, 'settings', 'globalFragranceOptions'), {
                ...cleanedOptions,
                updatedAt: new Date().toISOString()
            });

            // 2. Identify all fragrance categories (Attar, Perfume, Unisex, Traditional, Men's Collection, etc.)
            const fragranceCats = categories.filter(c => {
                const name = (c.name || '').toLowerCase();
                return name.includes('attar') || name.includes('perfume') || name.includes('unisex') || name.includes('traditional') || name.includes("men's collection");
            });

            const fragranceCatIds = fragranceCats.map(c => c.id);

            // Find all matching products or products with fragranceOptions configured
            const matchingProducts = products.filter(p => {
                const pCats = p.category_ids || (p.category_id ? [p.category_id] : []);
                const isCatMatch = pCats.some((id: string) => fragranceCatIds.includes(id));
                const isTitleMatch = (p.title || '').toLowerCase().includes('perfume') || (p.title || '').toLowerCase().includes('attar');
                const isOptionEnabled = p.fragranceOptions?.enabled === true;
                return isCatMatch || isTitleMatch || isOptionEnabled;
            });

            let updatedCount = 0;
            for (const prod of matchingProducts) {
                await updateDoc(doc(db, "products", prod.id), {
                    fragranceOptions: {
                        ...cleanedOptions,
                        enabled: true
                    },
                    priceOnRequest: false,
                    updatedAt: new Date().toISOString()
                });
                updatedCount++;
            }

            alert(`Global Master Fragrance Prices updated and applied to ${updatedCount} products store-wide!`);
            setIsGlobalFragranceModalOpen(false);
        } catch (err: any) {
            console.error("Error updating global fragrance options:", err);
            alert(`Error updating global prices: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteProduct = async (p: any) => {
        if (!window.confirm('Delete this product permanently?')) return;
        try {
            await deleteDoc(doc(db, "products", p.id));
        } catch (err: any) {
            alert(err.message);
        }
    };

    // --- Category Handlers ---
    const handleSaveCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const data: any = {
                name: newCategory.name,
                slug: newCategory.slug,
                imageUrl: newCategory.imageUrl,
                parentId: newCategory.parentId || '',
                updatedAt: new Date().toISOString()
            };
            
            if (editingCategory?.id) {
                await updateDoc(doc(db, "categories", editingCategory.id), data);
                alert('Category updated!');
            } else {
                data.createdAt = new Date().toISOString();
                await addDoc(collection(db, "categories"), data);
                alert('Category created!');
            }
            setNewCategory({ name: '', slug: '', imageUrl: '', parentId: '' });
            setEditingCategory(null);
            setIsCategoryModalOpen(false);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCategory = async (c: any) => {
        const directChildren = categories.filter((sub) => sub.parentId === c.id);
        const grandChildren = categories.filter((leaf) => directChildren.some((sub) => sub.id === leaf.parentId));
        const totalDescendants = directChildren.length + grandChildren.length;
        const msg = totalDescendants > 0
            ? `Delete category "${c.name}" and its ${totalDescendants} subsection(s)? Products will remain intact.`
            : `Delete category "${c.name}"? This will not delete products in this category.`;
        if (!window.confirm(msg)) return;
        try {
            for (const leaf of grandChildren) {
                await deleteDoc(doc(db, "categories", leaf.id));
            }
            for (const sub of directChildren) {
                await deleteDoc(doc(db, "categories", sub.id));
            }
            await deleteDoc(doc(db, "categories", c.id));
        } catch (err: any) {
            alert(err.message);
        }
    };

    // --- Banner Handlers ---
    const handleAddBanner = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const imageUrl = newBanner.imageUrl;

            if (!imageUrl) return alert('Please provide an image URL');

            const bannerData = {
                title: newBanner.title,
                description: newBanner.description,
                position: newBanner.position,
                image_path: imageUrl,
                mobile_image_path: newBanner.mobileImageUrl || '',
                mediaType: newBanner.mediaType || 'image',
                mobileMediaType: newBanner.mobileMediaType || newBanner.mediaType || 'image',
                ctaLink: newBanner.ctaLink || '/collections',
                displayMode: newBanner.displayMode || 'top',
                objectFit: newBanner.objectFit || 'cover',
                mobileObjectFit: newBanner.mobileObjectFit || 'cover',
                hideHeroText: newBanner.hideHeroText || false,
                heroTextColor: newBanner.heroTextColor || 'white',
                borderRadius: newBanner.borderRadius || '0',
                aspectRatio: newBanner.aspectRatio || '21/9',
                mobileAspectRatio: newBanner.mobileAspectRatio || '9/16',
                updatedAt: new Date().toISOString()
            };

            if (editingBanner) {
                await updateDoc(doc(db, "banners", editingBanner.id), bannerData);
                alert('Banner updated!');
            } else {
                await addDoc(collection(db, "banners"), {
                    ...bannerData,
                    createdAt: new Date().toISOString()
                });
                alert('Banner created!');
            }

            setNewBanner({ title: '', description: '', position: 'home', imageUrl: '', mobileImageUrl: '', mediaType: 'image', mobileMediaType: 'image', ctaLink: '/collections', displayMode: 'top', objectFit: 'cover', mobileObjectFit: 'cover', hideHeroText: false, heroTextColor: 'white', borderRadius: '0', aspectRatio: '21/9', mobileAspectRatio: '9/16' });
            setEditingBanner(null);
            setIsBannerModalOpen(false);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleEditBanner = (b: any) => {
        setEditingBanner(b);
        setNewBanner({
            title: b.title || '',
            description: b.description || '',
            position: b.position || 'home',
            imageUrl: b.image_path || '',
            mobileImageUrl: b.mobile_image_path || '',
            mediaType: b.mediaType || 'image',
            mobileMediaType: b.mobileMediaType || b.mediaType || 'image',
            ctaLink: b.ctaLink || '/collections',
            displayMode: b.displayMode || 'top',
            objectFit: b.objectFit || 'cover',
            mobileObjectFit: b.mobileObjectFit || 'cover',
            hideHeroText: b.hideHeroText || false,
            heroTextColor: b.heroTextColor || 'white',
            borderRadius: b.borderRadius || '0',
            aspectRatio: b.aspectRatio || '21/9',
            mobileAspectRatio: b.mobileAspectRatio || '9/16'
        });
        setIsBannerModalOpen(true);
    };

    const handleDeleteBanner = async (b: any) => {
        if (!window.confirm('Delete this banner?')) return;
        try {
            await deleteDoc(doc(db, "banners", b.id));
        } catch (err: any) {
            alert(err.message);
        }
    };

    // --- Bulk Imports ---
    const handleBulkImportUnisex = async () => {
        if (!window.confirm('Import Unisex collection products?')) return;
        setLoading(true);
        try {
            const driveUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1000`;
            const productsList = [
    {
        title: "Baccarat Rouge 540",
        driveId: "1-LhNr4FrR_FHQ8f1mjwbGBOrynnYv_3L",
        description: "A radiant fragrance inspired by warm amber and airy sweetness. Smooth, elegant, and unforgettable, it leaves a luxurious scent trail that feels both bold and refined.",
        material: "Luxury Inspired Scent"
    },
    {
        title: "Vanilla",
        driveId: "1TZ1Yhq1sQ5sYpVN2Tjj109Es8el7_7DC",
        description: "Soft, creamy, and comforting. This fragrance highlights the natural sweetness of vanilla, creating a warm and inviting scent perfect for everyday elegance.",
        material: "Gourmand"
    },
    {
        title: "Chocolate",
        driveId: "1OtStGr7U8lO8UIRTuxRBzlxvWl1iQJSp",
        description: "Rich and indulgent, Chocolate delivers the deep aroma of dark cocoa with a smooth gourmand sweetness. A bold fragrance that feels warm and deliciously luxurious.",
        material: "Gourmand"
    },
    {
        title: "Coffee",
        driveId: "1OpRF3Brp6GVe4FBxxboZBub0igYNpYo3",
        description: "Inspired by the rich aroma of freshly roasted coffee beans, this scent is deep, warm, and energizing. Perfect for those who love bold and cozy fragrances.",
        material: "Aromatic"
    },
    {
        title: "Sandalwood",
        driveId: "1nyjPcvcup01ZjfSSk0HyfRkNFa25xrjr",
        description: "A timeless woody fragrance built around the calming depth of sandalwood. Smooth, warm, and naturally elegant with a peaceful and grounding character.",
        material: "Woody"
    },
    {
        title: "Tobacco Vanilla",
        driveId: "10QweBWQ-uyQm883gfAUttXYysoYQaYKm",
        description: "A luxurious blend of warm tobacco leaves and smooth vanilla sweetness. Deep, rich, and sophisticated with a slightly smoky warmth.",
        material: "Oriental"
    },
    {
        title: "Lost Cherry",
        driveId: null, // No Drive image provided — update manually from admin dashboard
        description: "A vibrant fragrance bursting with sweet cherry notes balanced with a smooth warm base. Playful, bold, and irresistibly captivating.",
        material: "Fruity"
    }
] ;

            let attarPerfumeId = categories.find(c => {
                const n = (c.name || '').toLowerCase().trim();
                return (n === 'attar, perfume' || n === 'attar perfume') && (!c.parentId);
            })?.id;
            if (!attarPerfumeId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Attar, Perfume', slug: 'attar-perfume', createdAt: new Date().toISOString() });
                attarPerfumeId = ref.id;
            }

            let unisexId = categories.find(c => c.name.toLowerCase().trim() === 'unisex' && c.parentId === attarPerfumeId)?.id;
            if (!unisexId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Unisex', slug: 'unisex', parentId: attarPerfumeId, createdAt: new Date().toISOString() });
                unisexId = ref.id;
            }

            for (const prod of productsList) {
                const imageUrl = prod.driveId ? driveUrl(prod.driveId) : '';
                await addDoc(collection(db, 'products'), {
                    title: prod.title,
                    description: prod.description,
                    price: 0,
                    priceOnRequest: true,
                    category_id: unisexId,
                    images: imageUrl ? [imageUrl] : [],
                    discount: 0,
                    rating: 0,
                    reviewCount: 0,
                    showRating: false,
                    gender: 'unisex',
                    weight: '',
                    material: prod.material || 'Premium Scent',
                    hallmarkInfo: '',
                    deliveryInfo: 'Free delivery available',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Import complete!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkImportAttars = async () => {
        if (!window.confirm('Import Traditional Attars?')) return;
        setLoading(true);
        try {
            const driveUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1000`;
            const productsList = [
    {
        title: "Mitti Attar",
        driveId: "1aTARhvQSwppIbNhryhD58BJb9RCsRUGv",
        description: "Mitti Attar captures the magical aroma of the first rain touching dry earth. This traditional fragrance brings the nostalgic scent of wet soil, creating a calm and grounding experience. Soft, earthy, and natural, Mitti Attar is perfect for those who love the pure essence of nature."
    },
    {
        title: "Rain Drop Mitti Attar",
        driveId: "17dwyI0wKi5b82M-3JOS_nQ9_CYD2wkgZ",
        description: "Rain Drop Mitti Attar blends the soothing scent of fresh rain with the rich aroma of earth. It creates a refreshing fragrance that feels like standing outside during a gentle monsoon shower. Light, clean, and comforting, this attar is perfect for daily wear."
    },
    {
        title: "Dark Mitti Attar",
        driveId: "1Cjzr1KnewStnGDBNZ4H2_JUxJnpxsyk_",
        description: "Dark Mitti Attar is a deeper and richer version of the classic earthy fragrance. With intense soil notes and a warm natural base, it gives a bold and long-lasting aroma inspired by deep wet earth after heavy rain."
    },
    {
        title: "Kesar Attar",
        driveId: "13HL23sIjClmQv1ulC9oKqmk2n42Z7LV3",
        description: "Kesar Attar is a luxurious fragrance inspired by pure saffron. Warm, rich, and slightly sweet, this attar carries the royal essence of one of the world's most precious spices. Perfect for special occasions and elegant evenings."
    },
    {
        title: "Kesar Chandan Attar",
        driveId: "1Hpkk8gEswx7tDf7P5zhfZeETii6AC64X",
        description: "Kesar Chandan Attar beautifully blends the richness of saffron with the calming warmth of sandalwood. The result is a smooth, royal fragrance that feels both spiritual and luxurious. Ideal for traditional gatherings and festive moments."
    },
    {
        title: "Royal Saffron Attar",
        driveId: "1Mk3PncMPe2En4S2ItFCFf7EQd00vGSre",
        description: "Royal Saffron Attar is a bold and majestic fragrance crafted from the essence of saffron. With its deep warm notes and luxurious aroma, it reflects elegance and richness, making it perfect for those who appreciate royal-style perfumes."
    },
    {
        title: "Chandan Attar",
        driveId: "1XF2tf26Z9tadJrIokCbxMSSjcJ1Oy3Il",
        description: "Chandan Attar is a timeless fragrance made from the soothing aroma of sandalwood. Known for its calming and spiritual character, this attar provides a soft, woody scent that feels peaceful and refreshing throughout the day."
    },
    {
        title: "Kasturi Attar",
        driveId: "19ojj2P5GeTvEuN3KGs5twcGqXYluM1rL",
        description: "Kasturi Attar carries the deep, mysterious aroma inspired by traditional musk fragrances. Warm, sensual, and rich, this attar offers a powerful scent that leaves a strong and unforgettable impression."
    },
    {
        title: "Kewda Attar",
        driveId: "1evBumDtfjE9E7VKYrsTDp0C85HlFRn__",
        description: "Kewda Attar is a fresh floral fragrance derived from the delicate aroma of kewda flowers. Light, sweet, and refreshing, it brings a natural floral elegance that is perfect for everyday wear."
    }
] ;

            let attarPerfumeId = categories.find(c => {
                const n = (c.name || '').toLowerCase().trim();
                return (n === 'attar, perfume' || n === 'attar perfume') && (!c.parentId);
            })?.id;
            if (!attarPerfumeId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Attar, Perfume', slug: 'attar-perfume', createdAt: new Date().toISOString() });
                attarPerfumeId = ref.id;
            }

            let traditionalId = categories.find(c => c.name.toLowerCase().trim() === 'traditional' && c.parentId === attarPerfumeId)?.id;
            if (!traditionalId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Traditional', slug: 'traditional', parentId: attarPerfumeId, createdAt: new Date().toISOString() });
                traditionalId = ref.id;
            }

            for (const prod of productsList) {
                await addDoc(collection(db, 'products'), {
                    title: prod.title,
                    description: prod.description,
                    price: 0,
                    priceOnRequest: true,
                    category_id: traditionalId,
                    images: [driveUrl(prod.driveId)],
                    discount: 0,
                    rating: 0,
                    reviewCount: 0,
                    showRating: false,
                    gender: 'unisex',
                    weight: '',
                    material: 'Pure Attar',
                    hallmarkInfo: '',
                    deliveryInfo: 'Free delivery available',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Import complete!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkImportMensCollection = async () => {
        if (!window.confirm("Import Men's Collection?")) return;
        setLoading(true);
        try {
            const driveUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1000`;
            
            // 17 items inside Men's collection
            const mensCollection = [
                { title: "Inspired by Bleu de Chanel — Office Wear", desc: "A refined and confident fragrance for the modern professional. Fresh citrus and woody notes create a clean, sophisticated scent that leaves a lasting impression in meetings, offices, and formal environments.", category: "Office Wear", img: "1KnEXfvaFNxA8qCarFoH0uf3FCEdBvTRy" },
                { title: "Inspired by Prada L'Homme — Office Wear", desc: "A smooth and elegant fragrance with powdery and fresh notes. Perfect for office environments where subtle sophistication and class matter.", category: "Office Wear", img: "1LAHf-7FGrHW2bzZvvGhcaOtMAawTWOZQ" },
                { title: "Inspired by Armani Code — Office Wear", desc: "A balanced blend of citrus, spice, and warm woods. Ideal for professionals who want a confident yet smooth fragrance during long workdays.", category: "Office Wear", img: "1hC0NdTKtkUq3n_xGpqT4UHwRTmIKABzo" },
                { title: "Inspired by Weekend by Burberry — Office & Casual Wear", desc: "A relaxed fresh fragrance with soft citrus and woody notes. Perfect for workdays that transition into casual evenings.", category: "Office Wear", img: "1sFyZnX4nScXPm0T1V1DrsnKrQvVQbsZv" },
                { title: "Inspired by Jaguar Classic — Office Wear", desc: "A clean masculine fragrance with a bold dark character. Perfect for office wear with a powerful and stylish professional vibe.", category: "Office Wear", img: "14CCcjNoQb_kiOWIUYcsRbTUZLeUoELPb" },
                { title: "Inspired by Azzaro Chrome — Office Wear", desc: "A refreshing aquatic fragrance that feels crisp and energizing. Great for office environments and daytime professional settings.", category: "Office Wear", img: "1WoSjgNdNJJtHD0llcv223Th7f7kcfA57" },
                { title: "Inspired by Mr. Burberry — Office Wear", desc: "A classy and modern fragrance blending citrus freshness with woody depth. Ideal for professionals who want a refined signature scent.", category: "Office Wear", img: "1gNZhjs97BN0Ypn6hLwwY8uQ1Olmf5P5j" },
                { title: "Inspired by CK One — Fresh Daily Wear", desc: "A light and refreshing fragrance perfect for everyday use. Citrus freshness keeps you feeling clean and energetic all day long.", category: "Daily Wear", img: "1v3iM8DR-ELfJP9D-GK8MHplCtXfb4ZVj" },
                { title: "Aura Splash — Fresh Casual Daily Wear", desc: "A bright and uplifting fragrance designed for everyday freshness. Perfect for casual outings, college, and daily routines.", category: "Daily Wear", img: "14533hhVSDZg911lHdjKuy7t77IJUFBvh" },
                { title: "Aura Astron — Light Fresh Daily Wear", desc: "A smooth and refreshing scent designed for comfortable daily wear with a modern fresh vibe that lasts all day.", category: "Daily Wear", img: "1NCkrlH2skS2UJAtn8gXG73ZCKC3Vbx7D" },
                { title: "Aura Re Energy — Energetic Fresh Daily Wear", desc: "A lively and refreshing fragrance that boosts your mood and keeps you feeling energized throughout the day.", category: "Daily Wear", img: "1TJBvOJsaUtuEA90CpsQjQQbyxxMywJLe" },
                { title: "Aura Lemon Grass — Natural Fresh Daily Wear", desc: "A crisp herbal fragrance with bright citrus and lemon grass notes. Perfect for those who enjoy clean, natural freshness.", category: "Daily Wear", img: "1ns48zxfY_5YkP-CQqvO65HH6DkV12XEu" },
                { title: "Inspired by Acqua di Gio — Aquatic Daily Wear", desc: "A fresh aquatic fragrance with citrus and marine notes. Ideal for warm days and everyday freshness.", category: "Daily Wear", img: "1xeu6dqJOTfN46_x27LxH91ex5lMmWMR9" },
                { title: "Inspired by Cool Water Intense — Daily Wear", desc: "A bold aquatic fragrance with deep, fresh energy. Perfect for daily wear and warm-weather adventures.", category: "Daily Wear", img: "1yz6uOk4d8sEa8_YJCSmj60TIvgwEcYl4" },
                { title: "Cool Khus — Ultra Fresh Gym Wear", desc: "A cooling earthy fragrance with traditional khus freshness. Perfect after workouts or for hot summer days outdoors.", category: "Gym Wear", img: "1aOMEGGPVjH-L6HCdYAiDAEWUZPy7td6y" },
                { title: "Royal Khamis — Fresh Herbal Gym Wear", desc: "A refreshing herbal fragrance designed to keep you feeling clean and energized after intense physical activity.", category: "Gym Wear", img: "1NS_fs8o5zGQVwPbWenuoNWq28r99qngF" },
                { title: "Santruni — Citrus Fresh Gym Wear", desc: "A vibrant citrus fragrance that feels bright, energetic, and refreshing after workouts or outdoor activities.", category: "Gym Wear", img: "1uKZmwjhwfY6vG4o0u92jWCnHsm1kbsN1" }
            ];

            let attarPerfumeId = categories.find(c => {
                const n = (c.name || '').toLowerCase().trim();
                return (n === 'attar, perfume' || n === 'attar perfume') && (!c.parentId);
            })?.id;
            if (!attarPerfumeId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Attar, Perfume', slug: 'attar-perfume', createdAt: new Date().toISOString() });
                attarPerfumeId = ref.id;
            }

            let mensCollectionId = categories.find(c => c.name.toLowerCase().trim() === "men's collection" && c.parentId === attarPerfumeId)?.id;
            if (!mensCollectionId) {
                const ref = await addDoc(collection(db, 'categories'), { name: "Men's Collection", slug: 'mens-collection', parentId: attarPerfumeId, createdAt: new Date().toISOString() });
                mensCollectionId = ref.id;
            }

            for (const item of mensCollection) {
                let subSubId = categories.find(c => c.name.toLowerCase().trim() === item.category.toLowerCase().trim() && c.parentId === mensCollectionId)?.id;
                if (!subSubId) {
                    const ref = await addDoc(collection(db, 'categories'), { name: item.category, slug: item.category.toLowerCase().replace(/ /g, '-'), parentId: mensCollectionId, createdAt: new Date().toISOString() });
                    subSubId = ref.id;
                }

                await addDoc(collection(db, "products"), {
                    title: item.title,
                    description: item.desc,
                    price: 0,
                    priceOnRequest: true,
                    category_id: subSubId,
                    images: [driveUrl(item.img)],
                    discount: 0,
                    rating: 0,
                    reviewCount: 0,
                    showRating: false,
                    gender: 'men',
                    weight: '100ml',
                    material: 'Premium Fragrance',
                    hallmarkInfo: '',
                    deliveryInfo: 'Free delivery available',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Import complete!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkImportNewUploads = async () => {
        if (!window.confirm("Import products from Uploads?")) return;
        setLoading(true);
        try {
            alert("Please run bulk_import_uploads.mjs via CLI to import uploads products!");
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkImportRings = async () => {
        if (!window.confirm("Import Rings collection?")) return;
        setLoading(true);
        try {
            const driveUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1000`;
            const productsList = [
    { title: "Solitaire Radiance Gold Band", driveId: "12k1mGJcbl_94uMNYXiVkCbV994FZGIxy" },
    { title: "Elegance Oval Sparkle Gold Ring", driveId: "19jYZSy3F-7EAkqiBu0JU_ETnCrf-qmvj" },
    { title: "Majestic Solitaire Gold Ring", driveId: "1X-f9ONYeMXlI5hOZfmJ9VP_pm9dSljdM" },
    { title: "Vintage Brilliance Gold Ring", driveId: "1pV14ruG1ZE97Ckaq3pSVDdn52YvqOj1H" },
    { title: "Classic Halo Gold Ring", driveId: "1sj_lPw6MlIL_QuLrUcUfaKUFVy3tbhe4" },
    { title: "Luminous Gemstone Gold Ring", driveId: "1wN46OIqrCoqbc_tnf-avov6E_pmbeX6s" }
] ;

            let ringsCatId = categories.find(c => {
                const n = (c.name || '').toLowerCase().trim();
                return n === 'rings' || n === 'gold rings';
            })?.id;

            if (!ringsCatId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Rings', slug: 'rings', createdAt: new Date().toISOString() });
                ringsCatId = ref.id;
            }

            for (const prod of productsList) {
                await addDoc(collection(db, 'products'), {
                    title: prod.title,
                    description: `A meticulously crafted gold ring designed for timeless elegance.`,
                    price: 0,
                    priceOnRequest: true,
                    category_id: ringsCatId,
                    images: [driveUrl(prod.driveId)],
                    discount: 0,
                    rating: 0,
                    reviewCount: 0,
                    showRating: false,
                    gender: 'unisex',
                    weight: 'Standard',
                    material: 'Gold',
                    hallmarkInfo: 'Hallmarked 916',
                    deliveryInfo: 'Free delivery available',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Import complete!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkImportNewChains = async () => {
        if (!window.confirm("Add all 10 chains?")) return;
        setLoading(true);
        try {
            const driveUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1000`;
            const newChains = [
                { title: "Heavy Textured Bismarck Chain", driveId: "1EZ_qLJWODUiHx9F7aPW7wvnIOmPnjNtR", description: "A substantial, multi-strand gold chain with a complex, textured pattern and exquisite detailing. A bold and luxurious piece." },
                { title: "Woven Mesh Chain with Filigree", driveId: "1DuwoH-SBg8SXtIooaMXRbxdj4xZvCQAd", description: "A thick, woven gold mesh chain punctuated by decorative, barrel-shaped filigree stations. Classic and intricate." },
                { title: "Classic Gold Rope Chain", driveId: "1GQdIjgzHEsEZpTufTN9civ6o8EECMluX", description: "A traditional gold rope chain with a classic twisted, braided texture. A versatile staple for any collection." },
                { title: "Trio of Rope Chains", driveId: "1Zch2vNLdYKiDmwyUXGQFPw0hMtgPjyNx", description: "Three classic gold rope chains of varying lengths, highlighting their characteristic thick, spiraling design." },
                { title: "Tiered Gold Bead Chain", driveId: "1mD_v08eCRZor_aDPgdmIn1G4xnfktc4g", description: "A highly ornate, tiered chain featuring rows of small gold beads arranged cylindrically, separated by textured cylindrical links." },
                { title: "Double Woven Gold Chains", driveId: "1PMDj9Affly_BBuOGJAso7UuSCuwERRq9", description: "A pair of bold gold chains showcasing a thick woven mesh style alongside a slightly more compact braided design." },
                { title: "Spiraling Gold Rope Chain", driveId: "11KaKP2ijYWbqFynoki1HSjnjlwpCspaI", description: "A beautifully crafted medium-thickness gold rope chain highlighting its spiraling, textured links and solid profile." },
                { title: "Textured Wheat Mesh Chain", driveId: "1G6HFfGUGFbDxNefui8In5M8fXU2KHB0z", description: "A very thick gold chain with a detailed, scaly surface texture, featuring smooth gold cylindrical sleeves spaced along its length." },
                { title: "Multi-Strand Segmented Chain", driveId: "1KqdJTW4AsFH2R178BlYgG4f1WavzMZQw", description: "A heavy, wide gold chain featuring intricate locking segments that create a unique, textured, multi-strand look." },
                { title: "Byzantine Filigree Box Chain", driveId: "1EXuQigDXq0DKdzPc4lrAsDCkqeqTQB3n", description: "A unique and highly ornate chain with boxy links, meticulously crafted with filigree-textured designs in an architectural style." }
            ];

            let chainsCatId = categories.find(c => c.name.toLowerCase().trim() === 'chains' && !c.parentId)?.id;
            if (!chainsCatId) {
                const ref = await addDoc(collection(db, 'categories'), { name: 'Chains', slug: 'chains', createdAt: new Date().toISOString() });
                chainsCatId = ref.id;
            }

            for (const prod of newChains) {
                await addDoc(collection(db, 'products'), {
                    title: prod.title,
                    description: prod.description,
                    price: 0,
                    priceOnRequest: true,
                    category_id: chainsCatId,
                    images: [driveUrl(prod.driveId)],
                    discount: 0,
                    rating: 0,
                    reviewCount: 0,
                    showRating: false,
                    gender: 'unisex',
                    weight: 'Standard',
                    material: 'Gold',
                    hallmarkInfo: 'Hallmarked 916',
                    deliveryInfo: 'Free delivery available',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Import complete!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAttarCollection = async () => {
        if (!window.confirm("Delete all products in Traditional Attars?")) return;
        setLoading(true);
        try {
            const attarPerfumeId = categories.find(c => c.name.toLowerCase().trim().includes('attar'))?.id;
            const subId = categories.find(c => c.name.toLowerCase().trim() === 'traditional' && c.parentId === attarPerfumeId)?.id;
            if (!subId) return alert("Traditional category not found");

            const q = query(collection(db, "products"), where("category_id", "==", subId));
            const snap = await getDocs(q);
            for (const d of snap.docs) {
                await deleteDoc(doc(db, "products", d.id));
            }
            alert('Deleted ' + snap.size + ' products.');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteUnisexCollection = async () => {
        if (!window.confirm("Delete all products in Unisex?")) return;
        setLoading(true);
        try {
            const attarPerfumeId = categories.find(c => c.name.toLowerCase().trim().includes('attar'))?.id;
            const subId = categories.find(c => c.name.toLowerCase().trim() === 'unisex' && c.parentId === attarPerfumeId)?.id;
            if (!subId) return alert("Unisex category not found");

            const q = query(collection(db, "products"), where("category_id", "==", subId));
            const snap = await getDocs(q);
            for (const d of snap.docs) {
                await deleteDoc(doc(db, "products", d.id));
            }
            alert('Deleted ' + snap.size + ' products.');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteMensCollection = async () => {
        if (!window.confirm("Delete Men's Collection products?")) return;
        setLoading(true);
        try {
            const attarPerfumeId = categories.find(c => c.name.toLowerCase().trim().includes('attar'))?.id;
            const mensCollectionId = categories.find(c => c.name.toLowerCase().trim() === "men's collection" && c.parentId === attarPerfumeId)?.id;
            if (!mensCollectionId) return alert("Men's Collection not found");

            const subSubIds = categories.filter(c => c.parentId === mensCollectionId).map(c => c.id);
            const allTargetIds = [mensCollectionId, ...subSubIds];

            let count = 0;
            for (const targetId of allTargetIds) {
                const q = query(collection(db, "products"), where("category_id", "==", targetId));
                const snap = await getDocs(q);
                for (const d of snap.docs) {
                    await deleteDoc(doc(db, "products", d.id));
                    count++;
                }
            }
            alert('Deleted ' + count + ' products.');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkUpdate = async () => {
        if (selectedProductIds.length === 0) return;
        setLoading(true);
        try {
            const updates: any = {};
            if (bulkUpdateType === 'category') {
                updates.category_id = bulkUpdateValue;
            } else if (bulkUpdateType === 'price') {
                updates.price = Number(bulkUpdateValue);
            } else if (bulkUpdateType === 'weight') {
                updates.weight = bulkUpdateValue;
            } else if (bulkUpdateType === 'discount') {
                updates.discount = Number(bulkUpdateValue);
            } else if (bulkUpdateType === 'material') {
                updates.material = bulkUpdateValue;
            } else if (bulkUpdateType === 'priceOnRequest') {
                updates.priceOnRequest = bulkUpdateValue === 'true';
            }

            for (const id of selectedProductIds) {
                await updateDoc(doc(db, "products", id), {
                    ...updates,
                    updatedAt: new Date().toISOString()
                });
            }
            alert('Updated ' + selectedProductIds.length + ' products!');
            setSelectedProductIds([]);
            setShowBulkUpdateModal(false);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCopyImageUrls = () => {
        if (selectedProductIds.length === 0) return;
        const selectedProducts = products.filter(p => selectedProductIds.includes(p.id));
        const urls = selectedProducts.map(p => p.images?.[0] || '').filter(url => url !== '').join('\n');
        navigator.clipboard.writeText(urls)
            .then(() => {
                setCopyUrlsSuccess(true);
                setTimeout(() => setCopyUrlsSuccess(false), 2000);
            })
            .catch(err => alert("Copy failed: " + err));
    };

    const handleBulkDelete = async () => {
        if (selectedProductIds.length === 0) return;
        if (!window.confirm(`Delete ${selectedProductIds.length} selected products permanently?`)) return;
        setLoading(true);
        try {
            for (const id of selectedProductIds) {
                await deleteDoc(doc(db, "products", id));
            }
            alert('Deleted ' + selectedProductIds.length + ' products!');
            setSelectedProductIds([]);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const toggleProductSelection = (id: string) => {
        if (selectedProductIds.includes(id)) {
            setSelectedProductIds(selectedProductIds.filter(x => x !== id));
        } else {
            setSelectedProductIds([...selectedProductIds, id]);
        }
    };

    const toggleAllProductsSelection = () => {
        if (selectedProductIds.length === filteredProducts.length) {
            setSelectedProductIds([]);
        } else {
            setSelectedProductIds(filteredProducts.map(p => p.id));
        }
    };

    // Filtered Products
    const filteredProducts = products.filter(p => {
        if (bestSellersOnly && !p.isBestSeller) return false;
        if (productCatFilter !== 'all') {
            const pCat = p.categoryId || p.category_id || '';
            const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
            if (pCat !== productCatFilter && !pCats.includes(productCatFilter)) return false;
        }
        const queryStr = searchQuery.toLowerCase().trim();
        return (
            (p.title || '').toLowerCase().includes(queryStr) ||
            (p.description || '').toLowerCase().includes(queryStr) ||
            (p.material || '').toLowerCase().includes(queryStr)
        );
    });

    return (
        <div className="min-h-screen bg-[#faf9f6] flex flex-col lg:flex-row font-sans">
            {/* Sidebar Navigation */}
            <aside className="w-full lg:w-80 bg-charcoal text-white p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-gold/10 shrink-0">
                <div>
                    {/* Brand Header */}
                    <div className="flex items-center gap-4 mb-10 pb-8 border-b border-white/10 cursor-pointer" onClick={() => navigate('/')}>
                        <div className="w-12 h-12 bg-gold-gradient rounded-2xl flex items-center justify-center shadow-xl shadow-gold/25">
                            <span className="font-serif font-bold text-xl text-white">A</span>
                        </div>
                        <div>
                            <h2 className="font-serif text-lg tracking-wider font-bold">AADITYA’S AURA</h2>
                            <p className="text-[9px] uppercase tracking-widest text-gold font-bold">Admin Console</p>
                        </div>
                    </div>

                    <nav className="space-y-2 flex-grow">
                        {[
                            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                            { id: 'orders', label: 'Orders & Payments', icon: CreditCard, count: orders.length, badge: orderCounts.cod_pending > 0 ? `${orderCounts.cod_pending} New` : undefined },
                            { id: 'products', label: 'Products', icon: ShoppingBag, count: stats.products },
                            { id: 'bestSellers', label: 'Best Sellers', icon: Star, count: products.filter(p => p.isBestSeller).length },
                            { id: 'carts', label: 'Active Carts', icon: ShoppingCart, count: stats.carts },
                            { id: 'categories', label: 'Categories', icon: Grid, count: stats.categories },
                            { id: 'banners', label: 'Banners', icon: ImageIcon, count: stats.banners },
                            { id: 'settings', label: 'Store Settings', icon: Bell },
                            { id: 'testPayment', label: 'Payment Test', icon: Coins },
                        ].map(item => (
                            <motion.button
                                key={item.id}
                                whileHover={{ x: 4, backgroundColor: 'rgba(191, 149, 63, 0.1)' }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => { setActiveTab(item.id); setSelectedProductIds([]); }}
                                className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl text-sm font-bold transition-all uppercase tracking-widest cursor-pointer ${
                                    activeTab === item.id ? 'gold-gradient text-white shadow-xl shadow-gold/10' : 'text-white/60 hover:text-white'
                                }`}
                            >
                                <div className="flex items-center gap-4">
                                    <item.icon size={18} />
                                    <span>{item.label}</span>
                                </div>
                                {item.badge ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white shadow-xs">
                                        {item.badge}
                                    </span>
                                ) : (item.count !== undefined) ? (
                                    <span className={`text-xs font-mono font-medium ${activeTab === item.id ? 'text-white/90' : 'text-white/30'}`}>
                                        {item.count}
                                    </span>
                                ) : null}
                            </motion.button>
                        ))}
                    </nav>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 hidden lg:block">
                    <button onClick={handleLogout} className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm font-bold text-red-400 hover:text-red-300 transition-colors uppercase tracking-widest">
                        <LogOut size={18} />
                        <span>Exit Console</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-grow p-6 md:p-12 pb-24 lg:pb-12 max-w-[1600px] overflow-y-auto">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                    <div>
                        <h1 className="text-2xl md:text-4xl font-serif mb-1 md:mb-2 text-charcoal">
                            {activeTab === 'dashboard' && 'Portfolio Overview'}
                            {activeTab === 'products' && 'Product Master'}
                            {activeTab === 'bestSellers' && 'Home Best Sellers'}
                            {activeTab === 'categories' && 'Global Categories'}
                            {activeTab === 'banners' && 'Visual Banners'}
                            {activeTab === 'carts' && 'Active Shopping Carts'}
                            {activeTab === 'orders' && 'Orders & Payments'}
                            {activeTab === 'settings' && 'Store Control Center'}
                            {activeTab === 'testPayment' && 'Gateway Test Tool'}
                        </h1>
                        <p className="text-charcoal/30 text-xs md:text-sm font-light italic">“Powering the Aaditya Aura Experience”</p>
                    </div>

                    {/* Quick Action Button */}
                    <div className="flex flex-wrap items-center gap-4">
                        {/* Order Notification Status & Trigger Button */}
                        {notificationPermission === 'granted' ? (
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleTestNotification}
                                className="px-4 py-3.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-wider shadow-sm hover:bg-emerald-500/20 transition-all cursor-pointer"
                                title="Click to test order audio chime & desktop alert"
                            >
                                <BellRing size={16} className="text-emerald-600 animate-pulse" />
                                <span>Order Alerts Active</span>
                            </motion.button>
                        ) : notificationPermission === 'denied' ? (
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => alert('Notifications are blocked by your browser settings. Please click the site info/lock icon next to the URL bar and set Notifications to Allow.')}
                                className="px-4 py-3.5 bg-red-500/10 border border-red-500/30 text-red-700 font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-wider cursor-pointer"
                            >
                                <BellOff size={16} className="text-red-600" />
                                <span>Alerts Blocked</span>
                            </motion.button>
                        ) : (
                            <motion.button
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={handleRequestNotificationPermission}
                                className="px-5 py-3.5 gold-gradient text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-lg shadow-gold/20 shimmer cursor-pointer"
                            >
                                <Bell size={16} className="animate-bounce" />
                                <span>Allow Order Notifications</span>
                            </motion.button>
                        )}
                        {activeTab === 'products' && (
                            <div className="flex gap-3">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setIsGlobalFragranceModalOpen(true)}
                                    className="px-6 py-4 gold-gradient text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-gold/20"
                                >
                                    <Sparkles size={16} />
                                    Global Fragrance Master
                                </motion.button>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setEditingProduct({ title: '', price: 0, images: [], category_ids: [], showRating: true, codAvailable: false })}
                                    className="px-6 py-4 bg-charcoal text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-charcoal/10"
                                >
                                    <Plus size={16} />
                                    Add Piece
                                </motion.button>
                            </div>
                        )}
                        {activeTab === 'categories' && (
                            <div className="flex flex-wrap gap-3">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setIsCategoryModalOpen(true)}
                                    className="px-6 py-4 bg-charcoal text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-charcoal/10"
                                >
                                    <Plus size={16} />
                                    Add Category
                                </motion.button>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleSyncSilverAndGifting}
                                    disabled={isSyncingSilverCats}
                                    className="px-6 py-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-amber-600/20"
                                >
                                    <Sparkles size={16} />
                                    {isSyncingSilverCats ? 'Syncing Firestore...' : 'Sync Silver & Gifting'}
                                </motion.button>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setIsCategoryFragranceModalOpen(true)}
                                    className="px-6 py-4 gold-gradient text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-gold/20"
                                >
                                    <Sparkles size={16} />
                                    Category Fragrance Prices
                                </motion.button>
                            </div>
                        )}
                        {activeTab === 'banners' && (
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setIsBannerModalOpen(true)}
                                className="px-6 py-4 bg-charcoal text-white font-bold rounded-2xl text-xs flex items-center gap-2 uppercase tracking-widest shadow-xl shadow-charcoal/10"
                            >
                                <Plus size={16} />
                                Add Banner
                            </motion.button>
                        )}
                    </div>
                </div>

                {/* Tab Views */}
                <div className="space-y-8">
                    {/* Dashboard Tab */}
                    {activeTab === 'dashboard' && (
                        <div className="space-y-8">
                            {/* Quick Actions Bar */}
                            <div className="flex flex-wrap items-center gap-3 bg-white border border-gold/15 p-4 rounded-[24px] shadow-xs">
                                <button
                                    type="button"
                                    onClick={() => { setActiveTab('products'); setEditingProduct({ title: '', price: 0, images: [], category_ids: [], showRating: true, codAvailable: false }); }}
                                    className="px-4 py-2.5 bg-[#0a0a0a] hover:bg-[#c2410c] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                    <Plus size={15} /> Add Product
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('bestSellers')}
                                    className="px-4 py-2.5 bg-[#f5f5f5] hover:bg-[#e6e6e6] text-[#0a0a0a] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                    <Star size={15} className="text-[#c2410c]" /> Manage Best Sellers
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('orders')}
                                    className="px-4 py-2.5 bg-[#f5f5f5] hover:bg-[#e6e6e6] text-[#0a0a0a] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                    <CreditCard size={15} /> Check Orders ({orders.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('categories')}
                                    className="px-4 py-2.5 bg-[#f5f5f5] hover:bg-[#e6e6e6] text-[#0a0a0a] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                    <Grid size={15} /> Categories ({categories.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('settings')}
                                    className="px-4 py-2.5 bg-[#f5f5f5] hover:bg-[#e6e6e6] text-[#0a0a0a] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                    <Bell size={15} /> Store Settings
                                </button>
                                <a
                                    href="/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ml-auto px-4 py-2.5 border border-[#e6e6e6] hover:border-[#0a0a0a] text-[#0a0a0a] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                                >
                                    View Storefront ↗
                                </a>
                            </div>

                            {/* KPI Stat Cards (Clickable) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 md:gap-5">
                                <div className="bg-gradient-to-br from-gold/15 via-white to-amber-50/40 border border-gold/30 p-5 rounded-[24px] shadow-sm flex flex-col justify-between">
                                    <div className="flex items-center justify-between mb-3">
                                        <TrendingUp className="text-gold" size={24} />
                                        <span className="text-[9px] font-bold uppercase tracking-wider text-gold bg-gold/10 px-2 py-0.5 rounded-full">Revenue</span>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-black text-charcoal">₹{totalRevenue.toLocaleString()}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Paid Orders Value</p>
                                    </div>
                                </div>

                                <motion.div
                                    whileHover={{ y: -3 }}
                                    onClick={() => setActiveTab('orders')}
                                    className="bg-white border border-gold/15 p-5 rounded-[24px] hover:border-gold/40 hover:shadow-md transition-all shadow-sm cursor-pointer flex flex-col justify-between group"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <CreditCard className="text-gold group-hover:scale-110 transition-transform" size={24} />
                                        {orderCounts.cod_pending > 0 && (
                                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse">
                                                {orderCounts.cod_pending} New
                                            </span>
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-charcoal">{stats.orders}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Orders & Payments</p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    whileHover={{ y: -3 }}
                                    onClick={() => setActiveTab('products')}
                                    className="bg-white border border-gold/15 p-5 rounded-[24px] hover:border-gold/40 hover:shadow-md transition-all shadow-sm cursor-pointer flex flex-col justify-between group"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <ShoppingBag className="text-gold group-hover:scale-110 transition-transform" size={24} />
                                        <span className="text-[9px] font-bold text-charcoal/40">Catalog</span>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-charcoal">{stats.products}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Live Products</p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    whileHover={{ y: -3 }}
                                    onClick={() => setActiveTab('carts')}
                                    className="bg-white border border-gold/15 p-5 rounded-[24px] hover:border-gold/40 hover:shadow-md transition-all shadow-sm cursor-pointer flex flex-col justify-between group"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <ShoppingCart className="text-gold group-hover:scale-110 transition-transform" size={24} />
                                        <span className="text-[9px] font-bold text-charcoal/40">Active</span>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-charcoal">{stats.carts}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Active Carts</p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    whileHover={{ y: -3 }}
                                    onClick={() => setActiveTab('categories')}
                                    className="bg-white border border-gold/15 p-5 rounded-[24px] hover:border-gold/40 hover:shadow-md transition-all shadow-sm cursor-pointer flex flex-col justify-between group"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <Grid className="text-gold group-hover:scale-110 transition-transform" size={24} />
                                        <span className="text-[9px] font-bold text-charcoal/40">Taxonomy</span>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-charcoal">{stats.categories}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Categories</p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    whileHover={{ y: -3 }}
                                    onClick={() => setActiveTab('banners')}
                                    className="bg-white border border-gold/15 p-5 rounded-[24px] hover:border-gold/40 hover:shadow-md transition-all shadow-sm cursor-pointer flex flex-col justify-between group"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <ImageIcon className="text-gold group-hover:scale-110 transition-transform" size={24} />
                                        <span className="text-[9px] font-bold text-charcoal/40">Visuals</span>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-charcoal">{stats.banners}</h3>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 mt-0.5">Visual Banners</p>
                                    </div>
                                </motion.div>
                            </div>

                            {/* Recent Orders Live Stream Card */}
                            <div className="bg-white border border-gold/15 rounded-[32px] p-6 md:p-8 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gold/10">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <h3 className="font-serif font-bold text-xl text-charcoal">
                                                Recent Orders & Fragrance Dispatch Feed
                                            </h3>
                                        </div>
                                        <p className="text-xs text-charcoal/50 mt-1">
                                            Latest orders placed by customers with exact perfume type and ml size. Click any order to open full details.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setActiveTab('orders')}
                                        className="px-5 py-2.5 bg-gold/10 hover:bg-gold/20 text-gold rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
                                    >
                                        <span>View All Orders ({orders.length})</span>
                                        <ChevronRight size={14} />
                                    </button>
                                </div>

                                {orders.length === 0 ? (
                                    <div className="py-12 text-center text-charcoal/40 italic">
                                        No customer orders recorded yet. Place a test order to verify the workflow!
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gold/10 mt-2">
                                        {orders.slice(0, 5).map((order) => {
                                            const statusMeta = getOrderStatusMeta(order.status || (order.paymentMethod === 'cod' ? 'cod_pending' : 'paid'));
                                            return (
                                                <div
                                                    key={order.id}
                                                    onClick={() => setSelectedOrderForDetails(order)}
                                                    className="py-4.5 px-3 rounded-2xl hover:bg-gold/[0.03] transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group"
                                                >
                                                    {/* Left: Customer & Date */}
                                                    <div className="flex items-center gap-4 min-w-[200px]">
                                                        <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0">
                                                            <Package size={18} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-sm text-charcoal group-hover:text-gold transition-colors flex items-center gap-2">
                                                                <span>{order.userName || 'Guest Customer'}</span>
                                                                <span className="font-mono text-[10px] text-charcoal/40 font-normal">#{formatSafeOrderId(order.id, 6)}</span>
                                                            </div>
                                                            <div className="text-[11px] text-charcoal/50 mt-0.5">
                                                                {formatSafeDate(order.createdAt)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Center: Fragrance Items with Badges */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {Array.isArray(order.items) && order.items.map((it: any, i: number) => {
                                                                const parsed = parseOrderItem(it, order);
                                                                return (
                                                                    <div key={i} className="flex items-center gap-1.5 bg-zinc-50 border border-gold/10 px-2.5 py-1 rounded-xl text-xs">
                                                                        <span className="font-bold text-charcoal">{parsed.cleanTitle}</span>
                                                                        {parsed.categoryType === 'Attar' && (
                                                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                                                                                🌿 Attar • {parsed.size || '6ml'}
                                                                            </span>
                                                                        )}
                                                                        {parsed.categoryType === 'Perfume' && (
                                                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-300">
                                                                                ✨ Perfume • {parsed.size || '50-60ml'}
                                                                            </span>
                                                                        )}
                                                                        {parsed.categoryType === 'Jewellery' && (
                                                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                                                                                💎 Jewel
                                                                            </span>
                                                                        )}
                                                                        {(it.quantity > 1) && <span className="text-[10px] text-charcoal/50 font-bold">x{it.quantity}</span>}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>

                                                    {/* Right: Amount & Status & Action */}
                                                    <div className="flex items-center gap-4 shrink-0 self-end md:self-center">
                                                        <div className="text-right">
                                                            <span className="font-serif font-black text-base text-charcoal block">
                                                                {formatSafeCurrency(order.totalAmount)}
                                                            </span>
                                                            <span className="text-[10px] text-charcoal/50 uppercase font-bold block">
                                                                {order.paymentMethod === 'cod' ? 'COD' : 'Paid Online'}
                                                            </span>
                                                        </div>

                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusMeta.badgeBg}`}>
                                                            {statusMeta.label}
                                                        </span>

                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedOrderForDetails(order);
                                                            }}
                                                            className="p-2 rounded-xl text-charcoal/40 hover:text-gold hover:bg-gold/10 transition-colors"
                                                            title="View Order Details"
                                                        >
                                                            <Eye size={17} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Seeding Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                {/* Attars Seeding */}
                                <div className="bg-white border border-gold/10 p-8 rounded-[32px] shadow-sm">
                                    <h3 className="font-serif text-xl mb-2 text-charcoal">Traditional Attars</h3>
                                    <p className="text-xs text-charcoal/40 mb-6 leading-relaxed">Import 9 traditional earth-based Mitti & Saffron attars with pre-configured images and description lists.</p>
                                    <div className="flex gap-4">
                                        <button onClick={handleBulkImportAttars} disabled={loading} className="px-5 py-3 bg-gold text-white font-bold rounded-xl text-xs hover:bg-gold/90 transition-colors disabled:opacity-50">Bulk Add</button>
                                        <button onClick={handleDeleteAttarCollection} disabled={loading} className="px-5 py-3 border border-red-200 text-red-500 font-bold rounded-xl text-xs hover:bg-red-50 transition-colors disabled:opacity-50">Clear All</button>
                                    </div>
                                </div>

                                {/* Unisex Perfumes Seeding */}
                                <div className="bg-white border border-gold/10 p-8 rounded-[32px] shadow-sm">
                                    <h3 className="font-serif text-xl mb-2 text-charcoal">Unisex Perfumes</h3>
                                    <p className="text-xs text-charcoal/40 mb-6 leading-relaxed">Import 7 premium unisex collection perfumes (Baccarat Rouge 540, Sandalwood, Tobacco Vanilla, Vanilla, etc.).</p>
                                    <div className="flex gap-4">
                                        <button onClick={handleBulkImportUnisex} disabled={loading} className="px-5 py-3 bg-gold text-white font-bold rounded-xl text-xs hover:bg-gold/90 transition-colors disabled:opacity-50">Bulk Add</button>
                                        <button onClick={handleDeleteUnisexCollection} disabled={loading} className="px-5 py-3 border border-red-200 text-red-500 font-bold rounded-xl text-xs hover:bg-red-50 transition-colors disabled:opacity-50">Clear All</button>
                                    </div>
                                </div>

                                {/* Men's collection Seeding */}
                                <div className="bg-white border border-gold/10 p-8 rounded-[32px] shadow-sm">
                                    <h3 className="font-serif text-xl mb-2 text-charcoal">Men's Fragrances</h3>
                                    <p className="text-xs text-charcoal/40 mb-6 leading-relaxed">Import 17 signature inspired men's fragrances separated into Office Wear, Gym Wear, and Daily Wear.</p>
                                    <div className="flex gap-4">
                                        <button onClick={handleBulkImportMensCollection} disabled={loading} className="px-5 py-3 bg-gold text-white font-bold rounded-xl text-xs hover:bg-gold/90 transition-colors disabled:opacity-50">Bulk Add</button>
                                        <button onClick={handleDeleteMensCollection} disabled={loading} className="px-5 py-3 border border-red-200 text-red-500 font-bold rounded-xl text-xs hover:bg-red-50 transition-colors disabled:opacity-50">Clear All</button>
                                    </div>
                                </div>

                                {/* Rings Seeding */}
                                <div className="bg-white border border-gold/10 p-8 rounded-[32px] shadow-sm">
                                    <h3 className="font-serif text-xl mb-2 text-charcoal">Gold Rings</h3>
                                    <p className="text-xs text-charcoal/40 mb-6 leading-relaxed">Import 6 luxury designer gold rings (Halo, Solitaire Radiance, Vintage Brilliance, etc.).</p>
                                    <div className="flex gap-4">
                                        <button onClick={handleBulkImportRings} disabled={loading} className="px-5 py-3 bg-gold text-white font-bold rounded-xl text-xs hover:bg-gold/90 transition-colors disabled:opacity-50">Bulk Add</button>
                                    </div>
                                </div>

                                {/* Chains Seeding */}
                                <div className="bg-white border border-gold/10 p-8 rounded-[32px] shadow-sm">
                                    <h3 className="font-serif text-xl mb-2 text-charcoal">Gold Chains</h3>
                                    <p className="text-xs text-charcoal/40 mb-6 leading-relaxed">Import 10 Byzantine Box, Bismarck, and Mesh gold chain models with structured detail metadata.</p>
                                    <div className="flex gap-4">
                                        <button onClick={handleBulkImportNewChains} disabled={loading} className="px-5 py-3 bg-gold text-white font-bold rounded-xl text-xs hover:bg-gold/90 transition-colors disabled:opacity-50">Bulk Add</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Products Tab */}
                    {activeTab === 'bestSellers' && (
                        <div className="space-y-6">
                            <div className="bg-white border border-gold/10 rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h2 className="font-bold text-lg text-charcoal">
                                        Select Home Page Best Sellers ({products.filter((p) => p.isBestSeller).length} Selected)
                                    </h2>
                                    <p className="text-xs text-charcoal/50 mt-0.5">
                                        Click any product card below to add or remove it from the Best Sellers section on the Home page.
                                    </p>
                                </div>
                                <div className="flex items-center gap-3 bg-zinc-50 border border-gold/10 rounded-xl px-4 py-2.5 sm:w-72">
                                    <Search className="text-gold/50" size={16} />
                                    <input
                                        type="text"
                                        placeholder="Search products..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-transparent outline-none text-charcoal text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {products
                                    .filter((p) => {
                                        const q = searchQuery.toLowerCase().trim();
                                        return !q || (p.title || '').toLowerCase().includes(q);
                                    })
                                    .map((p) => (
                                        <div
                                            key={p.id}
                                            onClick={() => handleToggleBestSeller(p)}
                                            className={`bg-white rounded-2xl overflow-hidden border-2 cursor-pointer transition-all flex flex-col ${
                                                p.isBestSeller
                                                    ? 'border-[#ff6900] shadow-md'
                                                    : 'border-gold/10 hover:border-charcoal/30'
                                            }`}
                                        >
                                            <div className="relative aspect-[4/5] bg-zinc-100">
                                                {getPrimaryProductImage(p) && (
                                                    <DriveImage
                                                        src={getPrimaryProductImage(p)}
                                                        alt={p.title || ''}
                                                        className="w-full h-full object-cover"
                                                    />
                                                )}
                                                <span
                                                    className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                                                        p.isBestSeller
                                                            ? 'bg-[#ff6900] text-white'
                                                            : 'bg-black/60 text-white'
                                                    }`}
                                                >
                                                    <Star size={11} className={p.isBestSeller ? 'fill-white' : ''} />
                                                    {p.isBestSeller ? 'Selected' : 'Select'}
                                                </span>
                                            </div>
                                            <div className="p-3">
                                                <h4 className="font-bold text-xs text-charcoal line-clamp-1">{p.title}</h4>
                                                <p className="text-[11px] text-charcoal/50 mt-0.5">
                                                    ₹{(p.price || getStartingPrice(p) || 0).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'products' && (
                        <div className="space-y-6">
                            {/* Search bar + Best Sellers Filter */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                <div className="flex-1 flex items-center gap-4 bg-white border border-gold/10 rounded-2xl p-4 shadow-xs">
                                    <Search className="text-gold/40" size={20} />
                                    <input
                                        type="text"
                                        placeholder="Search catalog by title, material, concentration..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-transparent outline-none text-charcoal text-sm"
                                    />
                                </div>
                                <select
                                    aria-label="Filter by category"
                                    value={productCatFilter}
                                    onChange={(e) => setProductCatFilter(e.target.value)}
                                    className="px-4 py-4 bg-white border border-gold/15 rounded-2xl text-xs font-bold text-charcoal outline-none cursor-pointer"
                                >
                                    <option value="all">All Categories</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setBestSellersOnly((v) => !v)}
                                    className={`px-5 py-4 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border cursor-pointer transition-all ${
                                        bestSellersOnly
                                            ? 'bg-[#ff6900] text-white border-[#ff6900]'
                                            : 'bg-white text-charcoal border-gold/15 hover:border-charcoal'
                                    }`}
                                >
                                    <Star size={16} className={bestSellersOnly ? 'fill-white' : ''} />
                                    <span>Best Sellers ({products.filter((p) => p.isBestSeller).length})</span>
                                </button>
                            </div>

                            {/* Product List Table */}
                            <div className="bg-white border border-gold/10 rounded-[32px] overflow-hidden shadow-sm">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-gold/5 bg-gold/5">
                                                <th className="px-8 py-5 text-center w-12">
                                                    <button onClick={toggleAllProductsSelection} className="text-gold">
                                                        {selectedProductIds.length === filteredProducts.length ? <CheckSquare size={18} /> : <Square size={18} />}
                                                    </button>
                                                </th>
                                                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Product</th>
                                                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Details</th>
                                                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Price</th>
                                                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gold/10">
                                            {filteredProducts.map((p) => (
                                                <tr key={p.id} className="hover:bg-gold/[0.01]">
                                                    <td className="px-8 py-5 text-center">
                                                        <button onClick={() => toggleProductSelection(p.id)} className="text-gold/40 hover:text-gold transition-colors">
                                                            {selectedProductIds.includes(p.id) ? <CheckSquare size={18} className="text-gold" /> : <Square size={18} />}
                                                        </button>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-4">
                                                            {getPrimaryProductImage(p) && (
                                                                <div className="w-14 h-14 bg-zinc-50 border border-gold/10 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center">
                                                                    <DriveImage src={getPrimaryProductImage(p)} className="w-full h-full object-cover" alt="" />
                                                                </div>
                                                            )}
                                                            <div>
                                                                <h4 className="font-bold text-charcoal text-sm leading-tight">{p.title}</h4>
                                                                <p className="text-[10px] font-medium text-gold uppercase tracking-wider mt-1">{p.gender} • {p.weight || 'Standard'}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <span className="inline-block px-3 py-1 bg-charcoal/5 border border-charcoal/10 rounded-full text-[9px] font-bold uppercase text-charcoal/60 tracking-wider">{p.material || 'Generic'}</span>
                                                    </td>
                                                    <td className="px-8 py-5 font-serif font-bold text-charcoal">
                                                        {(p.fragranceOptions?.enabled !== false || (p.title || '').toLowerCase().includes('perfume') || (p.title || '').toLowerCase().includes('attar')) ? (
                                                            <div className="flex flex-col">
                                                                <span className="text-xs font-bold text-gold">From ₹{getStartingPrice(p).toLocaleString()}</span>
                                                                <span className="text-[9px] font-sans text-charcoal/40 font-normal">Variants Active</span>
                                                            </div>
                                                        ) : p.priceOnRequest ? (
                                                            <span className="text-[10px] font-bold tracking-wider text-green-600 uppercase">On Request</span>
                                                        ) : (
                                                            <div className="flex flex-col">
                                                                <span>₹{(p.price || 0).toLocaleString()}</span>
                                                                {p.codPrice && (
                                                                    <span className="text-[9px] font-bold text-amber-600">COD: ₹{p.codPrice.toLocaleString()}</span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-8 py-5 text-right whitespace-nowrap">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleBestSeller(p)}
                                                                title={p.isBestSeller ? 'Remove from Best Sellers' : 'Add to Best Sellers'}
                                                                className={`p-3 rounded-xl transition-all cursor-pointer ${
                                                                    p.isBestSeller
                                                                        ? 'bg-[#ff6900]/15 text-[#ff6900]'
                                                                        : 'text-charcoal/30 hover:text-[#ff6900] hover:bg-[#ff6900]/10'
                                                                }`}
                                                            >
                                                                <Star size={16} className={p.isBestSeller ? 'fill-[#ff6900]' : ''} />
                                                            </button>
                                                            <button onClick={() => setEditingProduct(p)} className="p-3 text-gold hover:bg-gold/10 rounded-xl transition-all"><Edit3 size={16} /></button>
                                                            <button onClick={() => handleDeleteProduct(p)} className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={16} /></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {filteredProducts.length === 0 && (
                                                <tr>
                                                    <td colSpan={5} className="px-8 py-12 text-center text-charcoal/40 font-serif">No products found matching query.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Carts Tab */}
                    {activeTab === 'carts' && (
                        <motion.div
                            key="carts"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-white border border-gold/10 rounded-[40px] overflow-hidden shadow-sm"
                        >
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-gold/5 bg-gold/5">
                                            <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">User</th>
                                            <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Product</th>
                                            <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Price</th>
                                            <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-charcoal/40 text-right">Date Added</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gold/10">
                                        {carts.map((cart, idx) => (
                                            <tr
                                                key={cart.id || idx}
                                                className="group hover:bg-gold/[0.02] transition-colors"
                                            >
                                                <td className="px-8 py-5 text-charcoal text-sm font-medium">
                                                    {cart.userEmail || 'Guest'}
                                                </td>
                                                <td className="px-8 py-5 text-charcoal">
                                                    <div className="flex items-center gap-4">
                                                        {cart.imageUrl && (
                                                            <div className="w-12 h-12 rounded-xl border border-gold/10 overflow-hidden bg-white shadow-sm flex-shrink-0">
                                                                <DriveImage src={cart.imageUrl} className="w-full h-full object-cover" alt={cart.productTitle || ''} />
                                                            </div>
                                                        )}
                                                        <div className="font-bold text-charcoal text-sm">{cart.productTitle || 'Product'}</div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 font-serif text-charcoal">
                                                    {cart.price === 'On Request' ? (
                                                        <span className="text-sm font-bold text-green-600 tracking-wider uppercase">Exclusive Pricing</span>
                                                    ) : (
                                                        formatSafeCurrency(cart.price)
                                                    )}
                                                </td>
                                                <td className="px-8 py-5 text-right text-xs text-charcoal/50">
                                                    {formatSafeDate(cart.createdAt, { dateStyle: 'medium' })}
                                                </td>
                                            </tr>
                                        ))}
                                        {carts.length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="px-8 py-12 text-center text-charcoal/40 text-sm">
                                                    No active carts found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}

                    {/* Orders Tab */}
                    {activeTab === 'orders' && (
                        <motion.div
                            key="orders"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-white border border-gold/10 rounded-[40px] overflow-hidden shadow-sm"
                        >
                            {/* Orders KPI Header Ribbons */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-6 bg-zinc-50 border-b border-gold/10">
                                <div className="bg-white p-3.5 rounded-2xl border border-gold/10 shadow-xs">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal/40 block">Total Orders</span>
                                    <span className="text-xl font-serif font-black text-charcoal mt-0.5 block">{orderCounts.all}</span>
                                </div>
                                <div className="bg-white p-3.5 rounded-2xl border border-gold/10 shadow-xs">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-700 block flex items-center gap-1">
                                        <Clock size={11} /> COD Pending
                                    </span>
                                    <span className="text-xl font-serif font-black text-amber-800 mt-0.5 block">{orderCounts.cod_pending}</span>
                                </div>
                                <div className="bg-white p-3.5 rounded-2xl border border-gold/10 shadow-xs">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700 block flex items-center gap-1">
                                        <CheckCircle2 size={11} /> Paid / Approved
                                    </span>
                                    <span className="text-xl font-serif font-black text-emerald-800 mt-0.5 block">{orderCounts.paid + orderCounts.approved}</span>
                                </div>
                                <div className="bg-white p-3.5 rounded-2xl border border-gold/10 shadow-xs">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-purple-700 block flex items-center gap-1">
                                        <Truck size={11} /> In Transit (Shipped)
                                    </span>
                                    <span className="text-xl font-serif font-black text-purple-800 mt-0.5 block">{orderCounts.shipped}</span>
                                </div>
                                <div className="bg-white p-3.5 rounded-2xl border border-amber-300/60 shadow-xs bg-amber-50/40">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 block">Code AURA Redeemed</span>
                                    {(() => {
                                        const auraOrders = orders.filter((o: any) => String(o.promoCode || '').toUpperCase() === 'AURA').length;
                                        const auraLeft = Math.max(0, 51 - auraOrders);
                                        return (
                                            <span className="text-xl font-serif font-black text-amber-900 mt-0.5 block">
                                                {auraOrders} / 51 <span className="text-[11px] font-sans font-bold text-amber-700">({auraLeft} left)</span>
                                            </span>
                                        );
                                    })()}
                                </div>
                                <div className="bg-white p-3.5 rounded-2xl border border-gold/20 shadow-xs bg-gradient-to-br from-white to-gold/5 col-span-2 sm:col-span-1">
                                    <span className="text-[10px] uppercase font-bold tracking-wider text-gold block">Total Revenue</span>
                                    <span className="text-xl font-serif font-black text-gold mt-0.5 block">₹{totalRevenue.toLocaleString()}</span>
                                </div>
                            </div>

                            {/* Search, Sort, and Status Filters */}
                            <div className="p-6 border-b border-gold/10 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between bg-white">
                                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-1 max-w-2xl">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/40" size={16} />
                                        <input
                                            type="text"
                                            placeholder="Search customer, phone, order ID, perfume name, or ml (e.g. 6ml, Flora)..."
                                            value={orderSearchQuery}
                                            onChange={(e) => setOrderSearchQuery(e.target.value)}
                                            className="w-full bg-zinc-50 border border-gold/15 rounded-xl py-2.5 pl-11 pr-4 text-xs text-charcoal focus:outline-none focus:border-gold transition-all"
                                        />
                                        {orderSearchQuery && (
                                            <button
                                                onClick={() => setOrderSearchQuery('')}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/30 hover:text-charcoal"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <ArrowUpDown size={14} className="text-gold/60 hidden sm:inline" />
                                        <select
                                            value={orderSort}
                                            onChange={(e: any) => setOrderSort(e.target.value)}
                                            className="bg-zinc-50 border border-gold/15 rounded-xl px-3 py-2.5 text-xs text-charcoal font-medium focus:outline-none focus:border-gold cursor-pointer"
                                        >
                                            <option value="newest">Sort: Newest First</option>
                                            <option value="oldest">Sort: Oldest First</option>
                                            <option value="amount_high">Amount: High to Low</option>
                                            <option value="amount_low">Amount: Low to High</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex gap-1.5 overflow-x-auto max-w-full pb-2 lg:pb-0 scrollbar-hide">
                                    {[
                                        { id: 'all', label: 'All', count: orderCounts.all },
                                        { id: 'cod_pending', label: 'COD Pending', count: orderCounts.cod_pending },
                                        { id: 'paid', label: 'Paid Online', count: orderCounts.paid },
                                        { id: 'approved', label: 'Approved', count: orderCounts.approved },
                                        { id: 'shipped', label: 'Shipped', count: orderCounts.shipped },
                                        { id: 'completed', label: 'Completed', count: orderCounts.completed },
                                        { id: 'rejected', label: 'Rejected', count: orderCounts.rejected },
                                        { id: 'cancelled', label: 'Cancelled', count: orderCounts.cancelled }
                                    ].map((tab) => (
                                        <button
                                            key={tab.id}
                                            onClick={() => setOrderFilter(tab.id)}
                                            className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                                                orderFilter === tab.id
                                                    ? 'bg-gold text-white shadow-sm'
                                                    : 'bg-zinc-50 border border-gold/10 text-charcoal/60 hover:border-gold/30'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                                                orderFilter === tab.id ? 'bg-white/25 text-white' : 'bg-charcoal/5 text-charcoal/60'
                                            }`}>
                                                {tab.count}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Orders Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-gold/10 bg-gold/5">
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Date & Order ID</th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Customer</th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40 min-w-[280px]">
                                                Perfume & Size (ML) Details
                                            </th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Destination</th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40">Payment & Status</th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40 text-right">Total</th>
                                            <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest text-charcoal/40 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gold/10">
                                        {sortedOrders.map((order, idx) => {
                                            const statusMeta = getOrderStatusMeta(order.status || (order.paymentMethod === 'cod' ? 'cod_pending' : 'paid'));
                                            return (
                                                <tr
                                                    key={order.id || idx}
                                                    onClick={() => setSelectedOrderForDetails(order)}
                                                    className="group hover:bg-gold/[0.03] transition-colors cursor-pointer"
                                                >
                                                    {/* Date & Order ID */}
                                                    <td className="px-6 py-5 text-xs whitespace-nowrap">
                                                        <div className="font-mono font-bold text-charcoal text-xs flex items-center gap-1.5">
                                                            <span>#{formatSafeOrderId(order.id, 8)}</span>
                                                        </div>
                                                        <div className="text-[11px] text-charcoal/50 mt-1">
                                                            {formatSafeDate(order.createdAt)}
                                                        </div>
                                                        <span className="text-[9px] text-gold font-bold uppercase tracking-wider block mt-1">
                                                            Click row to view
                                                        </span>
                                                    </td>

                                                    {/* Customer */}
                                                    <td className="px-6 py-5 text-charcoal">
                                                        <div className="font-bold text-sm text-charcoal group-hover:text-gold transition-colors">
                                                            {order.userName || 'Guest Customer'}
                                                        </div>
                                                        <div className="text-xs text-gold font-medium mt-0.5 font-mono">
                                                            {order.userPhone || 'No Phone'}
                                                        </div>
                                                        <div className="text-[11px] text-charcoal/40 truncate max-w-[140px]" title={order.userEmail}>
                                                            {order.userEmail}
                                                        </div>
                                                    </td>

                                                    {/* Purchased Items with Prominent ATTAR / PERFUME & ML BADGES */}
                                                    <td className="px-6 py-5 text-charcoal">
                                                        <div className="space-y-2.5">
                                                            {Array.isArray(order.items) && order.items.map((item: any, i: number) => {
                                                                const parsed = parseOrderItem(item, order);
                                                                return (
                                                                    <div key={i} className="flex items-start gap-3">
                                                                        {item.imageUrl && (
                                                                            <div className="w-11 h-11 rounded-xl border border-gold/15 overflow-hidden bg-white shadow-xs shrink-0 mt-0.5">
                                                                                <DriveImage src={item.imageUrl} className="w-full h-full object-cover" alt="" />
                                                                            </div>
                                                                        )}
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="text-xs font-bold text-charcoal leading-snug">
                                                                                {parsed.cleanTitle}
                                                                            </div>

                                                                            {/* High Visibility Badges for Type and ML */}
                                                                            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                                                                {parsed.categoryType === 'Attar' && (
                                                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                                                                        <span>🌿</span>
                                                                                        <span>ATTAR • {parsed.size || '6ml'}</span>
                                                                                    </span>
                                                                                )}
                                                                                {parsed.categoryType === 'Perfume' && (
                                                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-300 flex items-center gap-1">
                                                                                        <span>✨</span>
                                                                                        <span>PERFUME • {parsed.size || '50-60ml'}</span>
                                                                                    </span>
                                                                                )}
                                                                                {parsed.categoryType === 'Jewellery' && (
                                                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                                                                                        💎 JEWELLERY
                                                                                    </span>
                                                                                )}
                                                                                <span className="text-[10px] text-charcoal/50 font-bold">
                                                                                    {formatSafeCurrency(item.price)}
                                                                                </span>
                                                                                {(item.quantity > 1) && (
                                                                                    <span className="text-[9px] font-black text-charcoal/60 bg-zinc-100 px-1.5 py-0.2 rounded">
                                                                                        x{item.quantity}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </td>

                                                        {/* Destination */}
                                                        <td className="px-6 py-5 text-xs text-charcoal/70 leading-relaxed max-w-[200px]">
                                                            {order.shippingAddress ? (
                                                                <div>
                                                                    <p className="font-bold text-charcoal">{order.shippingAddress.fullName}</p>
                                                                    <p className="truncate" title={order.shippingAddress.addressLine1}>{order.shippingAddress.addressLine1}</p>
                                                                    <p className="font-medium text-charcoal/90">
                                                                        {order.shippingAddress.city}, {order.shippingAddress.state} - <span className="font-bold">{order.shippingAddress.pinCode}</span>
                                                                    </p>
                                                                </div>
                                                            ) : (
                                                                <span className="text-charcoal/30 italic">No Address Details</span>
                                                            )}
                                                        </td>

                                                        {/* Payment & Status */}
                                                        <td className="px-6 py-5">
                                                            <div className="mb-2">
                                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                                                                    order.paymentMethod === 'cod'
                                                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                }`}>
                                                                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
                                                                </span>
                                                            </div>
                                                            <div onClick={(e) => e.stopPropagation()}>
                                                                <select
                                                                    value={order.status || (order.paymentMethod === 'cod' ? 'cod_pending' : 'paid')}
                                                                    onChange={async (e) => {
                                                                        const newStatus = e.target.value;
                                                                        try {
                                                                            await updateDoc(doc(db, "orders", order.id), { status: newStatus });
                                                                            setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: newStatus } : o));
                                                                        } catch (err: any) {
                                                                            alert(`Failed to update status: ${err.message}`);
                                                                        }
                                                                    }}
                                                                    className="bg-white border border-gold/20 rounded-xl px-2 py-1 text-xs text-charcoal focus:outline-none focus:border-gold cursor-pointer font-sans shadow-2xs"
                                                                >
                                                                    <option value="cod_pending">COD Pending</option>
                                                                    <option value="upi_pending">UPI Pending</option>
                                                                    <option value="paid">Paid</option>
                                                                    <option value="approved">Approved</option>
                                                                    <option value="shipped">Shipped</option>
                                                                    <option value="completed">Completed</option>
                                                                    <option value="rejected">Rejected</option>
                                                                    <option value="cancelled">Cancelled</option>
                                                                </select>
                                                            </div>
                                                        </td>

                                                        {/* Total Amount */}
                                                        <td className="px-6 py-5 text-right font-serif font-black text-lg text-charcoal whitespace-nowrap">
                                                            ₹{(order.totalAmount || 0).toLocaleString()}
                                                        </td>

                                                        {/* Actions */}
                                                        <td className="px-6 py-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                            <div className="flex justify-end items-center gap-2">
                                                                <button
                                                                    onClick={() => setSelectedOrderForDetails(order)}
                                                                    className="px-3 py-1.5 bg-gold/10 hover:bg-gold/25 text-gold rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                                                    title="View all details, perfumes, addresses and actions"
                                                                >
                                                                    <Eye size={13} />
                                                                    <span>Details</span>
                                                                </button>

                                                                {order.status === 'cod_pending' && (
                                                                    <>
                                                                        <button
                                                                            onClick={async () => {
                                                                                try {
                                                                                    await updateDoc(doc(db, "orders", order.id), { status: 'approved' });
                                                                                    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: 'approved' } : o));
                                                                                } catch (err: any) {
                                                                                    alert(`Failed to approve: ${err.message}`);
                                                                                }
                                                                            }}
                                                                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                                                            title="Approve Order"
                                                                        >
                                                                            Approve
                                                                        </button>
                                                                    </>
                                                                )}

                                                                <button
                                                                    onClick={async () => {
                                                                        if (!window.confirm("Are you sure you want to delete this order permanently?")) return;
                                                                        try {
                                                                            await deleteDoc(doc(db, "orders", order.id));
                                                                            setOrders(prev => prev.filter(o => o.id !== order.id));
                                                                        } catch (err: any) {
                                                                            alert(`Failed to delete order: ${err.message}`);
                                                                        }
                                                                    }}
                                                                    className="p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-600 rounded-xl transition-all cursor-pointer"
                                                                    title="Delete Order Permanently"
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        {sortedOrders.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="px-8 py-16 text-center text-charcoal/40 text-sm">
                                                    <div className="max-w-sm mx-auto text-center space-y-3">
                                                        <Package size={36} className="mx-auto text-gold/30" />
                                                        <p className="font-serif font-bold text-base text-charcoal">No orders found matching criteria.</p>
                                                        <p className="text-xs text-charcoal/50">Try clearing the search query or changing the status filter.</p>
                                                        {(orderSearchQuery || orderFilter !== 'all') && (
                                                            <button
                                                                onClick={() => { setOrderSearchQuery(''); setOrderFilter('all'); }}
                                                                className="px-4 py-2 bg-gold/10 hover:bg-gold/20 text-gold text-xs font-bold rounded-xl uppercase tracking-wider"
                                                            >
                                                                Reset Filters
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}

                    {/* Categories Tab */}
                    {activeTab === 'categories' && (
                        <div className="space-y-4">
                            {categories.filter(c => !c.parentId).map((mainCat) => {
                                const subCats = categories.filter(c => c.parentId === mainCat.id);
                                const isExpanded = !!expandedCategoryIds[mainCat.id];
                                return (
                                    <div key={mainCat.id} className="bg-white border border-gold/15 rounded-3xl shadow-sm overflow-hidden">
                                        <div className="p-6 flex flex-wrap justify-between items-center gap-4 hover:bg-gold/[0.02] transition-colors">
                                            <div className="flex items-center gap-4">
                                                {mainCat.imageUrl ? (
                                                    <div className="w-14 h-14 rounded-full overflow-hidden border border-gold/20 flex-shrink-0">
                                                        <DriveImage src={mainCat.imageUrl} alt={mainCat.name} className="w-full h-full object-cover" />
                                                    </div>
                                                ) : (
                                                    <div className="w-14 h-14 rounded-full bg-gold/5 flex items-center justify-center text-gold/40 flex-shrink-0">
                                                        <Grid size={22} />
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-serif text-xl text-charcoal">{mainCat.name}</h4>
                                                        <span className="px-2.5 py-0.5 rounded-full bg-gold/10 text-gold text-[10px] font-bold uppercase tracking-wider">
                                                            {getCategoryProductCount(mainCat.id)} products
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] text-charcoal/40 uppercase tracking-widest">{mainCat.slug}</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCategory(null);
                                                        setNewCategory({ name: '', slug: '', imageUrl: '', parentId: mainCat.id });
                                                        setIsCategoryModalOpen(true);
                                                    }}
                                                    className="px-3 py-2 rounded-xl border border-gold/25 bg-white hover:bg-gold/10 text-gold text-[11px] font-bold flex items-center gap-1.5 transition-all"
                                                    title="Add subsection under this category"
                                                >
                                                    <Plus size={14} />
                                                    Add Subsection
                                                </button>
                                                {subCats.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleCategoryExpand(mainCat.id)}
                                                        className="px-4 py-2.5 rounded-xl border border-gold/20 bg-gold/5 hover:bg-gold/10 text-charcoal text-xs font-bold flex items-center gap-2 transition-all"
                                                    >
                                                        {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                                        {isExpanded ? 'Hide' : 'Open'} Subsections ({subCats.length})
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCategory(mainCat);
                                                        setIsCategoryModalOpen(true);
                                                    }}
                                                    className="p-3 text-gold hover:bg-gold/10 rounded-xl transition-all"
                                                    title="Edit category"
                                                >
                                                    <Edit3 size={18} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCategory(mainCat)}
                                                    className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                                    title="Delete category"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>

                                        {isExpanded && subCats.length > 0 && (
                                            <div className="border-t border-gold/10 bg-[#faf8f5] px-6 py-4 space-y-3">
                                                {subCats.map((subCat) => {
                                                    const grandChildCats = categories.filter(c => c.parentId === subCat.id);
                                                    const isSubExpanded = !!expandedCategoryIds[subCat.id];
                                                    return (
                                                        <div key={subCat.id} className="bg-white border border-gold/10 rounded-2xl overflow-hidden">
                                                            <div className="px-5 py-3.5 flex flex-wrap justify-between items-center gap-3">
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-gold font-bold text-sm">└</span>
                                                                    <div>
                                                                        <div className="flex items-center gap-2">
                                                                            <h5 className="font-semibold text-sm text-charcoal">{subCat.name}</h5>
                                                                            <span className="px-2 py-0.5 rounded-full bg-gold/10 text-gold text-[9px] font-bold">
                                                                                {getCategoryProductCount(subCat.id)} products
                                                                            </span>
                                                                        </div>
                                                                        <p className="text-[10px] text-charcoal/40 uppercase tracking-wider">{subCat.slug}</p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setEditingCategory(null);
                                                                            setNewCategory({ name: '', slug: '', imageUrl: '', parentId: subCat.id });
                                                                            setIsCategoryModalOpen(true);
                                                                        }}
                                                                        className="px-2.5 py-1.5 rounded-lg border border-gold/25 bg-white hover:bg-gold/10 text-gold text-[10px] font-bold flex items-center gap-1 transition-all"
                                                                        title="Add item under this subsection"
                                                                    >
                                                                        <Plus size={12} />
                                                                        Add Item
                                                                    </button>
                                                                    {grandChildCats.length > 0 && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => toggleCategoryExpand(subCat.id)}
                                                                            className="px-3 py-1.5 rounded-lg border border-gold/20 bg-gold/5 hover:bg-gold/10 text-charcoal text-[11px] font-bold flex items-center gap-1.5 transition-all"
                                                                        >
                                                                            {isSubExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                                                                            {isSubExpanded ? 'Hide' : 'Open'} Subsections ({grandChildCats.length})
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setEditingCategory(subCat);
                                                                            setIsCategoryModalOpen(true);
                                                                        }}
                                                                        className="p-2 text-gold hover:bg-gold/10 rounded-lg transition-all"
                                                                        title="Edit subcategory"
                                                                    >
                                                                        <Edit3 size={15} />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteCategory(subCat)}
                                                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                                        title="Delete subcategory"
                                                                    >
                                                                        <Trash2 size={15} />
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {isSubExpanded && grandChildCats.length > 0 && (
                                                                <div className="border-t border-gold/10 bg-[#faf8f5] px-5 py-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                                                    {grandChildCats.map((leaf) => (
                                                                        <div key={leaf.id} className="bg-white border border-gold/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                                                                            <div>
                                                                                <div className="flex items-center gap-1.5">
                                                                                    <p className="text-xs font-semibold text-charcoal">{leaf.name}</p>
                                                                                    <span className="px-1.5 py-0.5 rounded-full bg-gold/10 text-gold text-[9px] font-bold">
                                                                                        {getCategoryProductCount(leaf.id)}
                                                                                    </span>
                                                                                </div>
                                                                                <p className="text-[9px] text-charcoal/40 uppercase tracking-wider">{leaf.slug}</p>
                                                                            </div>
                                                                            <div className="flex items-center gap-1">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setEditingCategory(leaf);
                                                                                        setIsCategoryModalOpen(true);
                                                                                    }}
                                                                                    className="p-1.5 text-gold hover:bg-gold/10 rounded-lg"
                                                                                    title="Edit"
                                                                                >
                                                                                    <Edit3 size={13} />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleDeleteCategory(leaf)}
                                                                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                                                                                    title="Delete"
                                                                                >
                                                                                    <Trash2 size={13} />
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Banners Tab */}
                    {activeTab === 'banners' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {banners.map((b) => (
                                <div key={b.id} className="bg-white border border-gold/10 rounded-[32px] overflow-hidden group hover:border-gold/30 transition-all shadow-sm flex flex-col h-full">
                                    <div className="relative aspect-[21/9] bg-zinc-100 overflow-hidden">
                                        {b.mediaType === 'video' ? (
                                            <HLSVideo src={b.image_path} className="w-full h-full object-cover" objectFit="cover" />
                                        ) : (
                                            <DriveImage src={b.image_path} className="w-full h-full object-cover" alt={b.title || "Banner Image"} />
                                        )}
                                        {b.mobile_image_path && (
                                            <div className="absolute bottom-3 left-3 w-12 aspect-[9/16] rounded-lg overflow-hidden border-2 border-white shadow-lg bg-zinc-900" title="Phone 9:16 Banner">
                                                {b.mobileMediaType === 'video' ? (
                                                    <HLSVideo src={b.mobile_image_path} className="w-full h-full object-cover" objectFit="cover" />
                                                ) : (
                                                    <DriveImage src={b.mobile_image_path} className="w-full h-full object-cover" alt={`${b.title || 'Banner'} Mobile`} />
                                                )}
                                            </div>
                                        )}
                                        <span className="absolute top-4 left-4 px-2.5 py-1 bg-black/65 text-white rounded-full text-[9px] font-bold uppercase tracking-wider">
                                            21:9 {b.mobile_image_path ? '• 9:16 Phone' : ''}
                                        </span>
                                        <div className="absolute top-4 right-4 flex gap-2">
                                            <button onClick={() => handleEditBanner(b)} className="p-3 bg-white/90 hover:bg-white text-gold rounded-full transition-all shadow-md">
                                                <Edit3 size={16} />
                                            </button>
                                            <button onClick={() => handleDeleteBanner(b)} className="p-3 bg-white/90 hover:bg-white text-red-500 rounded-full transition-all shadow-md">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="p-8 flex-grow flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-start gap-4 mb-2">
                                                <h4 className="font-serif text-xl text-charcoal">{b.title || 'Untitled Banner'}</h4>
                                                <span className="px-3 py-1 bg-gold/5 border border-gold/10 text-gold rounded-full text-[9px] font-bold uppercase tracking-wider">{b.position}</span>
                                            </div>
                                            <p className="text-xs text-charcoal/50 leading-relaxed mb-4">{b.description || 'No description provided.'}</p>
                                        </div>
                                        <div className="text-[9px] font-mono text-charcoal/20 select-all truncate">{b.image_path}</div>
                                    </div>
                                </div>
                            ))}
                            {banners.length === 0 && (
                                <div className="col-span-2 text-center py-20 text-charcoal/40 font-serif text-lg">
                                    No visual banners added yet.
                                </div>
                            )}
                        </div>
                    )}

                    {/* Settings Tab */}
                    {activeTab === 'settings' && (
                        <div className="space-y-8">
                            <div className="max-w-2xl bg-white border border-gold/10 p-8 md:p-12 rounded-[40px] shadow-sm">
                                <div className="flex items-center gap-4 mb-6">
                                    <Bell className="text-gold" size={28} />
                                    <h3 className="font-serif text-2xl text-charcoal">Top Announcement Bar</h3>
                                </div>
                                <p className="text-sm text-charcoal/40 leading-relaxed">
                                    This bar appears at the very top of your website. Perfect for "Coming Soon" notices, flash sales, or special events.
                                </p>
                                <div className="space-y-6 pt-4">
                                    <div className="flex items-center justify-between p-4 bg-gold/5 rounded-2xl border border-gold/10">
                                        <div>
                                            <h4 className="font-bold text-sm text-charcoal">Show Announcement</h4>
                                            <p className="text-[10px] text-charcoal/40 uppercase tracking-widest">Enable or disable the top bar</p>
                                        </div>
                                        <button
                                            onClick={() => setAnnouncement({ ...announcement, show: !announcement.show })}
                                            className={`w-14 h-8 rounded-full transition-all relative ${announcement.show ? 'bg-gold' : 'bg-charcoal/10'}`}
                                        >
                                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${announcement.show ? 'left-7' : 'left-1'}`} />
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40 tracking-widest">Announcement Text</label>
                                        <input
                                            type="text"
                                            value={announcement.text}
                                            onChange={(e) => setAnnouncement({ ...announcement, text: e.target.value })}
                                            className="w-full bg-zinc-50 border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                            placeholder="Ex: Something Luxurious is Coming Soon..."
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gold/5">
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-bold text-sm text-charcoal flex items-center gap-2">
                                                    <Clock size={16} className="text-gold" />
                                                    Show Timer
                                                </h4>
                                                <button
                                                    onClick={() => setAnnouncement({ ...announcement, showTimer: !announcement.showTimer })}
                                                    className={`w-10 h-6 rounded-full transition-all relative ${announcement.showTimer ? 'bg-gold' : 'bg-charcoal/10'}`}
                                                >
                                                    <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${announcement.showTimer ? 'left-4.5' : 'left-0.5'}`} />
                                                </button>
                                            </div>
                                            <p className="text-[10px] text-charcoal/40 leading-tight">Display a live countdown reflecting the end date below.</p>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold uppercase text-charcoal/40 tracking-widest">End Date & Time</label>
                                            <input
                                                type="datetime-local"
                                                value={announcement.endDate}
                                                onChange={(e) => setAnnouncement({ ...announcement, endDate: e.target.value })}
                                                className="w-full bg-zinc-50 border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                            />
                                        </div>
                                    </div>
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleSaveAnnouncement}
                                        disabled={loading}
                                        className="w-full py-5 gold-gradient text-white font-bold rounded-2xl shadow-xl shadow-gold/20 disabled:opacity-50 shimmer mt-4"
                                    >
                                        {loading ? 'Saving Settings...' : 'Save Store Settings'}
                                    </motion.button>
                                </div>
                            </div>

                            {/* Real-time Order Desktop & Audio Notifications */}
                            <div className="max-w-2xl bg-white border border-gold/10 p-8 md:p-12 rounded-[40px] shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shrink-0">
                                            <BellRing size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-serif text-2xl text-charcoal">Real-time Order Alerts</h3>
                                            <p className="text-xs text-charcoal/40">Browser Popups & Audio Chimes for Incoming Orders</p>
                                        </div>
                                    </div>
                                    <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full border self-start sm:self-auto ${
                                        notificationPermission === 'granted' 
                                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                                            : notificationPermission === 'denied'
                                            ? 'bg-red-50 text-red-600 border-red-200'
                                            : 'bg-amber-50 text-amber-600 border-amber-200'
                                    }`}>
                                        {notificationPermission === 'granted' ? 'Granted' : notificationPermission === 'denied' ? 'Blocked' : 'Action Required'}
                                    </span>
                                </div>
                                
                                <p className="text-sm text-charcoal/60 leading-relaxed mb-6">
                                    Allow desktop browser notifications so you never miss a new order—even when working in another tab or application. When a customer completes checkout, your browser will play a pleasant chime sound and display a desktop notification popup.
                                </p>

                                <div className="space-y-4">
                                    {notificationPermission !== 'granted' && (
                                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
                                            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
                                            <div className="text-xs text-amber-900 leading-relaxed">
                                                {notificationPermission === 'denied' ? (
                                                    <span>Desktop notifications are currently <strong>blocked</strong> by your browser settings. Please click the site lock/settings icon near your browser address bar and set Notifications to <strong>Allow</strong>.</span>
                                                ) : (
                                                    <span>Desktop notification permission has not been granted yet. Click below to trigger the browser prompt and enable instant order popups.</span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {notificationPermission === 'granted' && (
                                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
                                            <CheckCircle2 className="text-emerald-600 shrink-0" size={18} />
                                            <span className="text-xs text-emerald-900 font-medium">
                                                Desktop notifications are enabled and active. Native popups & audio chime will trigger automatically on new orders.
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-4 pt-2">
                                        {notificationPermission !== 'granted' && (
                                            <motion.button
                                                whileHover={{ scale: 1.02 }}
                                                whileTap={{ scale: 0.98 }}
                                                onClick={handleRequestNotificationPermission}
                                                className="flex-1 py-4 gold-gradient text-white font-bold rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-gold/20 shimmer flex items-center justify-center gap-2 cursor-pointer"
                                            >
                                                <Bell size={16} />
                                                Allow Order Notifications
                                            </motion.button>
                                        )}
                                        <motion.button
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={handleTestNotification}
                                            className="py-4 px-6 bg-charcoal text-white font-bold rounded-2xl text-xs uppercase tracking-widest hover:bg-charcoal/90 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <Volume2 size={16} />
                                            Test Sound & Popup
                                        </motion.button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Test Payment Tab */}
                    {activeTab === 'testPayment' && (
                        <div className="max-w-2xl bg-white border border-gold/10 p-8 md:p-12 rounded-[40px] shadow-sm">
                            <div className="flex items-center gap-4 mb-6">
                                <Coins className="text-gold" size={28} />
                                <h3 className="font-serif text-2xl text-charcoal">Gateway Test Tool</h3>
                            </div>
                            <p className="text-sm text-charcoal/40 leading-relaxed mb-6">
                                Use this tool to test your Razorpay integration. Input an amount below to trigger a live or test payment transaction.
                            </p>
                            
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40 tracking-widest">Test Payment Amount (₹)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={testAmount}
                                        onChange={(e) => setTestAmount(e.target.value)}
                                        className="w-full bg-zinc-50 border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none font-bold text-lg text-charcoal"
                                        placeholder="Enter amount (e.g., 10)"
                                    />
                                    <p className="text-[10px] text-charcoal/30">Min: ₹1. All payments are processed through your configured Razorpay gateway.</p>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40 tracking-widest">Payment Description</label>
                                    <input
                                        type="text"
                                        value={testDescription}
                                        onChange={(e) => setTestDescription(e.target.value)}
                                        className="w-full bg-zinc-50 border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm text-charcoal"
                                        placeholder="Razorpay Gateway Test"
                                    />
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleRunTestPayment}
                                    className="w-full py-5 gold-gradient text-white font-bold rounded-2xl shadow-xl shadow-gold/20 flex items-center justify-center gap-2 cursor-pointer text-lg mt-4"
                                >
                                    <Coins size={20} />
                                    Pay ₹{Number(testAmount || 0).toLocaleString()} Now
                                </motion.button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Selection Floating Action Bar */}
            <AnimatePresence>
                {selectedProductIds.length > 0 && (
                    <motion.div
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 50, opacity: 0 }}
                        className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[90] bg-charcoal text-white px-8 py-5 rounded-3xl shadow-2xl flex items-center gap-8 border border-white/10"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full gold-gradient flex items-center justify-center text-white text-xs font-bold">{selectedProductIds.length}</div>
                            <span className="text-sm font-bold text-white/60 tracking-wider">SELECTED</span>
                        </div>
                        <div className="h-6 w-[1px] bg-white/10" />
                        <div className="flex gap-6">
                            <button onClick={() => setShowBulkUpdateModal(true)} className="flex items-center gap-2 text-xs font-bold hover:text-gold transition-colors uppercase tracking-widest">
                                <Grid size={16} className="text-gold" />
                                Bulk Update Mode
                            </button>
                            <button onClick={handleCopyImageUrls} className={`flex items-center gap-2 text-xs font-bold transition-colors uppercase tracking-widest ${copyUrlsSuccess ? 'text-emerald-400' : 'text-white/70 hover:text-white'}`}>
                                {copyUrlsSuccess ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                                {copyUrlsSuccess ? 'Copied!' : 'Copy URLs'}
                            </button>
                            <button onClick={handleBulkDelete} className="flex items-center gap-2 text-xs font-bold text-red-400 hover:text-red-500 transition-colors uppercase tracking-widest">
                                <Trash2 size={16} />
                                Delete
                            </button>
                        </div>
                        <div className="h-6 w-[1px] bg-white/10" />
                        <button onClick={() => setSelectedProductIds([])} className="p-2 hover:bg-white/10 rounded-full transition-colors group">
                            <X size={20} className="text-white/20 group-hover:text-white" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modals Section */}
            {/* Product Modal */}
            <AnimatePresence>
                {editingProduct && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.form
                            onSubmit={handleAddProduct}
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-zinc-50 border border-gold/20 w-full max-w-2xl rounded-[32px] md:rounded-[40px] p-6 md:p-10 overflow-y-auto max-h-[90vh] relative shadow-2xl"
                        >
                            <button
                                type="button"
                                onClick={() => setEditingProduct(null)}
                                className="absolute top-6 md:top-8 right-6 md:right-8 text-charcoal/20 hover:text-charcoal transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-2xl md:text-3xl font-serif mb-6 md:mb-8 text-charcoal">
                                {editingProduct.id ? "Edit Masterpiece" : "Add New Piece"}
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8">
                                <div className="col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Product Title</label>
                                    <input
                                        name="title"
                                        defaultValue={editingProduct.title}
                                        required
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="Royal Saffron Perfume..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Price (₹)</label>
                                    <input
                                        type="number"
                                        name="price"
                                        defaultValue={editingProduct.price}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="2499"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Discount (%)</label>
                                    <input
                                        type="number"
                                        name="discount"
                                        defaultValue={editingProduct.discount || 0}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="0"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">COD Price (₹)</label>
                                    <input
                                        type="number"
                                        name="codPrice"
                                        defaultValue={editingProduct.codPrice || ''}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="999 (Optional if differs)"
                                    />
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40 font-medium">Select Categories</label>
                                    <div className="p-4 bg-white border border-gold/10 rounded-2xl max-h-64 overflow-y-auto space-y-2">
                                        {categories.filter(c => !c.parentId).map((mainCat) => {
                                            const subCats = categories.filter(c => c.parentId === mainCat.id);
                                            const isExpanded = !!expandedCategoryIds[`form-${mainCat.id}`];
                                            return (
                                                <div key={mainCat.id} className="border border-gold/10 rounded-xl p-2.5 bg-[#faf8f5]/50">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <label className="flex items-center gap-2 text-xs font-semibold text-charcoal hover:text-gold cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedCategoryIdsForm.includes(mainCat.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedCategoryIdsForm([...selectedCategoryIdsForm, mainCat.id]);
                                                                    } else {
                                                                        setSelectedCategoryIdsForm(selectedCategoryIdsForm.filter(id => id !== mainCat.id));
                                                                    }
                                                                }}
                                                                className="rounded text-gold focus:ring-gold"
                                                            />
                                                            {mainCat.name}
                                                        </label>
                                                        {subCats.length > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleCategoryExpand(`form-${mainCat.id}`)}
                                                                className="text-[10px] font-bold text-gold hover:underline flex items-center gap-1"
                                                            >
                                                                {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                                                {isExpanded ? 'Hide' : 'Subsections'} ({subCats.length})
                                                            </button>
                                                        )}
                                                    </div>

                                                    {isExpanded && subCats.length > 0 && (
                                                        <div className="mt-2 pl-5 space-y-1.5 border-l-2 border-gold/20">
                                                            {subCats.map((subCat) => {
                                                                const leafCats = categories.filter(c => c.parentId === subCat.id);
                                                                const isSubExpanded = !!expandedCategoryIds[`form-${subCat.id}`];
                                                                return (
                                                                    <div key={subCat.id} className="space-y-1">
                                                                        <div className="flex items-center justify-between gap-2">
                                                                            <label className="flex items-center gap-2 text-xs text-charcoal hover:text-gold cursor-pointer">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={selectedCategoryIdsForm.includes(subCat.id)}
                                                                                    onChange={(e) => {
                                                                                        if (e.target.checked) {
                                                                                            setSelectedCategoryIdsForm([...selectedCategoryIdsForm, subCat.id]);
                                                                                        } else {
                                                                                            setSelectedCategoryIdsForm(selectedCategoryIdsForm.filter(id => id !== subCat.id));
                                                                                        }
                                                                                    }}
                                                                                    className="rounded text-gold focus:ring-gold"
                                                                                />
                                                                                {subCat.name}
                                                                            </label>
                                                                            {leafCats.length > 0 && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => toggleCategoryExpand(`form-${subCat.id}`)}
                                                                                    className="text-[10px] font-bold text-charcoal/60 hover:text-gold flex items-center gap-1"
                                                                                >
                                                                                    {isSubExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                                                                    {leafCats.length}
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                        {isSubExpanded && leafCats.length > 0 && (
                                                                            <div className="pl-5 grid grid-cols-2 gap-1 border-l border-gold/20">
                                                                                {leafCats.map((leaf) => (
                                                                                    <label key={leaf.id} className="flex items-center gap-1.5 text-[11px] text-charcoal/80 hover:text-gold cursor-pointer py-0.5">
                                                                                        <input
                                                                                            type="checkbox"
                                                                                            checked={selectedCategoryIdsForm.includes(leaf.id)}
                                                                                            onChange={(e) => {
                                                                                                if (e.target.checked) {
                                                                                                    setSelectedCategoryIdsForm([...selectedCategoryIdsForm, leaf.id]);
                                                                                                } else {
                                                                                                    setSelectedCategoryIdsForm(selectedCategoryIdsForm.filter(id => id !== leaf.id));
                                                                                                }
                                                                                            }}
                                                                                            className="rounded text-gold focus:ring-gold"
                                                                                        />
                                                                                        {leaf.name}
                                                                                    </label>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Description</label>
                                    <textarea
                                        name="description"
                                        defaultValue={editingProduct.description}
                                        rows={4}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none resize-none"
                                        placeholder="Describe the aesthetic, fragrance notes, or luxury detail..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Gender Type</label>
                                    <select
                                        name="gender"
                                        defaultValue={editingProduct.gender || 'unisex'}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                    >
                                        <option value="unisex">Unisex</option>
                                        <option value="men">Men</option>
                                        <option value="female">Women</option>
                                        <option value="kids">Kids</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Weight / Volume</label>
                                    <input
                                        name="weight"
                                        defaultValue={editingProduct.weight}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="100ml / 50g..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Material / Concentration</label>
                                    <input
                                        name="material"
                                        defaultValue={editingProduct.material}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="Eau de Parfum / Pure Oil..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Delivery Info</label>
                                    <input
                                        name="deliveryInfo"
                                        defaultValue={editingProduct.deliveryInfo || 'Free delivery available'}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="Ships in 2-3 business days..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Hallmark / Authenticity Info</label>
                                    <input
                                        name="hallmarkInfo"
                                        defaultValue={editingProduct.hallmarkInfo}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="100% Genuine, Certified..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Rating (0-5)</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        name="rating"
                                        defaultValue={editingProduct.rating || 0}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="4.8"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Reviews Count</label>
                                    <input
                                        type="number"
                                        name="reviewCount"
                                        defaultValue={editingProduct.reviewCount || 0}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="12"
                                    />
                                </div>
                                <div className="flex items-center gap-2 p-2">
                                    <input
                                        type="checkbox"
                                        name="showRating"
                                        defaultChecked={editingProduct.showRating}
                                        className="rounded text-gold focus:ring-gold"
                                    />
                                    <label className="text-xs font-bold uppercase text-charcoal/60 tracking-wider">Show Rating on Website</label>
                                </div>
                                <div className="flex items-center gap-2 p-2">
                                    <input
                                        type="checkbox"
                                        name="priceOnRequest"
                                        defaultChecked={editingProduct ? Boolean(editingProduct.priceOnRequest) : false}
                                        className="rounded text-gold focus:ring-gold"
                                    />
                                    <label className="text-xs font-bold uppercase text-charcoal/60 tracking-wider">Price on Request</label>
                                </div>
                                <div className="flex items-center gap-2 p-2">
                                    <input
                                        type="checkbox"
                                        name="codAvailable"
                                        defaultChecked={editingProduct.codAvailable}
                                        className="rounded text-gold focus:ring-gold"
                                    />
                                    <label className="text-xs font-bold uppercase text-charcoal/60 tracking-wider">Cash on Delivery (COD) Available</label>
                                </div>

                                {/* Fragrance Variant Settings Box */}
                                <div className="col-span-2 p-5 bg-gold/5 border border-gold/20 rounded-2xl space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-bold text-sm text-charcoal">Fragrance Variant Settings</h4>
                                            <p className="text-[10px] text-charcoal/50">Configure Attar (3ml, 6ml, 12ml) & Perfume (10-15ml, 20-25ml, 30ml, 50-60ml, 100ml) pricing</p>
                                        </div>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={fragranceOptions?.enabled || false}
                                                onChange={(e) => setFragranceOptions({ ...fragranceOptions, enabled: e.target.checked })}
                                                className="w-4 h-4 rounded text-gold focus:ring-gold"
                                            />
                                            <span className="text-xs font-bold text-gold uppercase tracking-wider">Enable Fragrance Options</span>
                                        </label>
                                    </div>

                                    {fragranceOptions?.enabled && (
                                        <div className="space-y-6 pt-3 border-t border-gold/15">
                                            {/* Attar Configuration */}
                                            <div className="space-y-3 bg-white p-4 rounded-xl border border-gold/15">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                                                        💧 Attar (Pure raw without alcohol)
                                                    </span>
                                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={fragranceOptions.attar?.enabled !== false}
                                                            onChange={(e) => setFragranceOptions({
                                                                ...fragranceOptions,
                                                                attar: { ...fragranceOptions.attar, enabled: e.target.checked }
                                                            })}
                                                            className="rounded text-gold focus:ring-gold"
                                                        />
                                                        <span className="text-[10px] font-bold text-charcoal/60">Enable Attar</span>
                                                    </label>
                                                </div>
                                                {fragranceOptions.attar?.enabled !== false && (
                                                    <div className="grid grid-cols-3 gap-3 pt-2">
                                                        {['3ml', '6ml', '12ml'].map((size) => (
                                                            <div key={size} className="space-y-1">
                                                                <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                    <span>{size} Price (₹)</span>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={fragranceOptions.attar?.[size]?.enabled !== false}
                                                                        onChange={(e) => setFragranceOptions({
                                                                            ...fragranceOptions,
                                                                            attar: {
                                                                                ...fragranceOptions.attar,
                                                                                [size]: {
                                                                                    ...fragranceOptions.attar?.[size],
                                                                                    enabled: e.target.checked,
                                                                                    price: fragranceOptions.attar?.[size]?.price || 0
                                                                                }
                                                                            }
                                                                        })}
                                                                        className="rounded text-gold focus:ring-gold"
                                                                    />
                                                                </div>
                                                                <input
                                                                    type="number"
                                                                    value={fragranceOptions.attar?.[size]?.price || 0}
                                                                    disabled={fragranceOptions.attar?.[size]?.enabled === false}
                                                                    onChange={(e) => setFragranceOptions({
                                                                        ...fragranceOptions,
                                                                        attar: {
                                                                            ...fragranceOptions.attar,
                                                                            [size]: {
                                                                                ...fragranceOptions.attar?.[size],
                                                                                price: Number(e.target.value)
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="w-full bg-zinc-50 border border-gold/10 rounded-xl p-2 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none disabled:opacity-40"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Perfume Configuration */}
                                            <div className="space-y-3 bg-white p-4 rounded-xl border border-gold/15">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                                                        💨 Perfume (35% Concentrated)
                                                    </span>
                                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={fragranceOptions.perfume?.enabled !== false}
                                                            onChange={(e) => setFragranceOptions({
                                                                ...fragranceOptions,
                                                                perfume: { ...fragranceOptions.perfume, enabled: e.target.checked }
                                                            })}
                                                            className="rounded text-gold focus:ring-gold"
                                                        />
                                                        <span className="text-[10px] font-bold text-charcoal/60">Enable Perfume</span>
                                                    </label>
                                                </div>
                                                {fragranceOptions.perfume?.enabled !== false && (
                                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                                                        {['10-15ml', '20-25ml', '30ml', '50-60ml', '100ml'].map((size) => (
                                                            <div key={size} className="space-y-1">
                                                                <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                    <span>{size} Price (₹)</span>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={fragranceOptions.perfume?.[size]?.enabled !== false}
                                                                        onChange={(e) => setFragranceOptions({
                                                                            ...fragranceOptions,
                                                                            perfume: {
                                                                                ...fragranceOptions.perfume,
                                                                                [size]: {
                                                                                    ...fragranceOptions.perfume?.[size],
                                                                                    enabled: e.target.checked,
                                                                                    price: fragranceOptions.perfume?.[size]?.price || 0
                                                                                }
                                                                            }
                                                                        })}
                                                                        className="rounded text-gold focus:ring-gold"
                                                                    />
                                                                </div>
                                                                <input
                                                                    type="number"
                                                                    value={fragranceOptions.perfume?.[size]?.price || 0}
                                                                    disabled={fragranceOptions.perfume?.[size]?.enabled === false}
                                                                    onChange={(e) => setFragranceOptions({
                                                                        ...fragranceOptions,
                                                                        perfume: {
                                                                            ...fragranceOptions.perfume,
                                                                            [size]: {
                                                                                ...fragranceOptions.perfume?.[size],
                                                                                price: Number(e.target.value)
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="w-full bg-zinc-50 border border-gold/10 rounded-xl p-2 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none disabled:opacity-40"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="col-span-2 space-y-4 pt-4 border-t border-gold/5">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40 block">Product Images (URLs)</label>
                                    <div className="space-y-2">
                                        {productImages.map((img, i) => (
                                            <div key={i} className="flex gap-2 items-center">
                                                <input
                                                    type="text"
                                                    value={img}
                                                    onChange={(e) => {
                                                        const newImgs = [...productImages];
                                                        newImgs[i] = formatImageUrl(e.target.value);
                                                        setProductImages(newImgs);
                                                    }}
                                                    className="flex-grow bg-white border border-gold/10 rounded-2xl p-3 text-xs outline-none focus:border-gold"
                                                    placeholder="Google Drive link or raw image URL"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setProductImages(productImages.filter((_, idx) => idx !== i))}
                                                    className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}
                                        <div className="flex gap-2 pt-2">
                                            <input
                                                type="text"
                                                value={newImgUrl}
                                                onChange={(e) => setNewImgUrl(e.target.value)}
                                                className="flex-grow bg-white border border-gold/10 rounded-2xl p-3 text-xs outline-none"
                                                placeholder="Add new Image URL..."
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (newImgUrl.trim()) {
                                                        setProductImages([...productImages, formatImageUrl(newImgUrl.trim())]);
                                                        setNewImgUrl('');
                                                    }
                                                }}
                                                className="px-4 py-3 bg-gold text-white font-bold rounded-2xl text-xs hover:bg-gold/90 transition-colors"
                                            >
                                                Add
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                disabled={loading}
                                className="w-full py-5 gold-gradient text-white font-bold rounded-2xl shadow-xl shadow-gold/20 disabled:opacity-50 shimmer"
                            >
                                {loading ? 'Publishing...' : (editingProduct.id ? 'Save Changes' : 'Publish Masterpiece')}
                            </motion.button>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Category Modal */}
            <AnimatePresence>
                {isCategoryModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.form
                            onSubmit={handleSaveCategory}
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-zinc-50 border border-gold/20 w-full max-w-md rounded-[32px] md:rounded-[40px] p-6 md:p-10 relative shadow-2xl"
                        >
                            <button
                                type="button"
                                onClick={() => { setIsCategoryModalOpen(false); setEditingCategory(null); setNewCategory({ name: '', slug: '', imageUrl: '', parentId: '' }); }}
                                className="absolute top-6 md:top-8 right-6 md:right-8 text-charcoal/20 hover:text-charcoal transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-xl md:text-2xl font-serif mb-6 text-charcoal">
                                {editingCategory ? "Edit Category" : "New Category"}
                            </h2>
                            <div className="space-y-4 mb-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Name</label>
                                    <input
                                        value={newCategory.name}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setNewCategory({
                                                ...newCategory,
                                                name: val,
                                                slug: editingCategory ? newCategory.slug : val.toLowerCase().replace(/ /g, '-')
                                            });
                                        }}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="Gold Collections"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Slug</label>
                                    <input
                                        value={newCategory.slug}
                                        onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value.toLowerCase().replace(/ /g, '-') })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                        placeholder="gold-collections"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Parent Category (optional)</label>
                                    <select
                                        value={newCategory.parentId}
                                        onChange={(e) => setNewCategory({ ...newCategory, parentId: e.target.value })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                    >
                                        <option value="">— None (Top-Level Category) —</option>
                                        {categories.filter(c => !c.parentId && c.id !== editingCategory?.id).map(mainCat => (
                                            <React.Fragment key={mainCat.id}>
                                                <option value={mainCat.id}>{mainCat.name}</option>
                                                {categories.filter(sub => sub.parentId === mainCat.id && sub.id !== editingCategory?.id).map(sub => (
                                                    <option key={sub.id} value={sub.id}>— {mainCat.name} › {sub.name}</option>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Category Image URL</label>
                                    <input
                                        type="text"
                                        value={newCategory.imageUrl}
                                        onChange={(e) => setNewCategory({ ...newCategory, imageUrl: formatImageUrl(e.target.value) })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        placeholder="https://example.com/... or Google Drive Link"
                                    />
                                    {newCategory.imageUrl && (
                                        <div className="mt-2 w-16 h-16 rounded-xl border border-gold/20 overflow-hidden bg-gray-50 flex items-center justify-center">
                                            <DriveImage src={newCategory.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                className="w-full py-4 gold-gradient text-white font-bold rounded-2xl shadow-lg shadow-gold/20 shimmer"
                            >
                                {editingCategory ? "Save Changes" : "Create Category"}
                            </motion.button>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Banner Modal */}
            <AnimatePresence>
                {isBannerModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.form
                            onSubmit={handleAddBanner}
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-zinc-50 border border-gold/20 w-full max-w-md rounded-[40px] p-6 md:p-10 overflow-y-auto max-h-[90vh] relative shadow-2xl"
                        >
                            <button
                                type="button"
                                onClick={() => { setIsBannerModalOpen(false); setEditingBanner(null); setNewBanner({ title: '', description: '', position: 'home', imageUrl: '', mobileImageUrl: '', mediaType: 'image', mobileMediaType: 'image', ctaLink: '/collections', displayMode: 'top', objectFit: 'cover', mobileObjectFit: 'cover', hideHeroText: false, heroTextColor: 'white', borderRadius: '0', aspectRatio: '21/9', mobileAspectRatio: '9/16' }); }}
                                className="absolute top-6 md:top-8 right-6 md:right-8 text-charcoal/20 hover:text-charcoal transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-2xl font-serif mb-6 text-gold">
                                {editingBanner ? "Refine Visual" : "New Visual Banner"}
                            </h2>
                            <div className="space-y-4 mb-8">
                                <input
                                    value={newBanner.title}
                                    onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                                    className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                    placeholder="Banner Title"
                                    required
                                />
                                <input
                                    value={newBanner.description}
                                    onChange={(e) => setNewBanner({ ...newBanner, description: e.target.value })}
                                    className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                    placeholder="Short Description"
                                />
                                <select
                                    value={newBanner.position}
                                    onChange={(e) => setNewBanner({ ...newBanner, position: e.target.value })}
                                    className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none"
                                >
                                    <option value="home">Home Page</option>
                                    <option value="collections">Collections Top</option>
                                </select>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Media Type</label>
                                        <select
                                            value={newBanner.mediaType}
                                            onChange={(e) => {
                                                const isVideo = e.target.value === 'video';
                                                setNewBanner({
                                                    ...newBanner,
                                                    mediaType: e.target.value,
                                                    imageUrl: formatImageUrl(newBanner.imageUrl, isVideo)
                                                });
                                            }}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        >
                                            <option value="image">Image</option>
                                            <option value="video">Video</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Display Mode</label>
                                        <select
                                            value={newBanner.displayMode}
                                            onChange={(e) => setNewBanner({ ...newBanner, displayMode: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        >
                                            <option value="top">Top Section</option>
                                            <option value="bg">Hero Background</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Crop Mode (Object Fit)</label>
                                        <select
                                            value={newBanner.objectFit}
                                            onChange={(e) => setNewBanner({ ...newBanner, objectFit: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        >
                                            <option value="cover">Perfect Cover (Fills Container)</option>
                                            <option value="contain">Show All (Adds Borders)</option>
                                            <option value="fill">Stretch Fit (No Cropping, Distorts)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Hero Text Style</label>
                                        <select
                                            value={newBanner.heroTextColor}
                                            onChange={(e) => setNewBanner({ ...newBanner, heroTextColor: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        >
                                            <option value="white">White Text</option>
                                            <option value="charcoal">Charcoal Text</option>
                                            <option value="gold">Golden Text</option>
                                            <option value="hidden">Hide Aura Title</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Mobile Crop Mode</label>
                                        <select
                                            value={newBanner.mobileObjectFit}
                                            onChange={(e) => setNewBanner({ ...newBanner, mobileObjectFit: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        >
                                            <option value="cover">Perfect Cover</option>
                                            <option value="contain">Show All</option>
                                            <option value="fill">Stretch Fit</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Border Radius (px)</label>
                                        <input
                                            value={newBanner.borderRadius}
                                            onChange={(e) => setNewBanner({ ...newBanner, borderRadius: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                            placeholder="0 or 24 or 32..."
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Desktop Aspect Ratio</label>
                                        <input
                                            value={newBanner.aspectRatio}
                                            onChange={(e) => setNewBanner({ ...newBanner, aspectRatio: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                            placeholder="21/9 or 16/9..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Mobile Aspect Ratio</label>
                                        <input
                                            value={newBanner.mobileAspectRatio}
                                            onChange={(e) => setNewBanner({ ...newBanner, mobileAspectRatio: e.target.value })}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                            placeholder="16/9 or 1/1..."
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 p-2">
                                    <input
                                        type="checkbox"
                                        checked={newBanner.hideHeroText}
                                        onChange={(e) => setNewBanner({ ...newBanner, hideHeroText: e.target.checked })}
                                        className="rounded text-gold focus:ring-gold"
                                        id="hideHeroText"
                                    />
                                    <label htmlFor="hideHeroText" className="text-xs font-bold uppercase text-charcoal/60 tracking-wider cursor-pointer">Hide Entire Hero Text Block</label>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Laptop / Desktop Link (21:9)</label>
                                    <input
                                        type="text"
                                        value={newBanner.imageUrl}
                                        onChange={(e) => setNewBanner({ ...newBanner, imageUrl: formatImageUrl(e.target.value, newBanner.mediaType === 'video') })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        placeholder="21:9 Desktop image or video URL (Google Drive / raw URL)"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-bold uppercase text-charcoal/40">Phone / Mobile Link (9:16)</label>
                                        <select
                                            value={newBanner.mobileMediaType}
                                            onChange={(e) => {
                                                const isVideo = e.target.value === 'video';
                                                setNewBanner({
                                                    ...newBanner,
                                                    mobileMediaType: e.target.value,
                                                    mobileImageUrl: formatImageUrl(newBanner.mobileImageUrl, isVideo)
                                                });
                                            }}
                                            className="bg-white border border-gold/10 rounded-lg px-2 py-1 text-[10px] font-bold text-charcoal outline-none"
                                        >
                                            <option value="image">Phone: Image</option>
                                            <option value="video">Phone: Video</option>
                                        </select>
                                    </div>
                                    <input
                                        type="text"
                                        value={newBanner.mobileImageUrl}
                                        onChange={(e) => setNewBanner({ ...newBanner, mobileImageUrl: formatImageUrl(e.target.value, newBanner.mobileMediaType === 'video') })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        placeholder="9:16 Phone image or video URL (optional, falls back to desktop)"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Button / Target Link</label>
                                    <input
                                        type="text"
                                        value={newBanner.ctaLink}
                                        onChange={(e) => setNewBanner({ ...newBanner, ctaLink: e.target.value })}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-sm"
                                        placeholder="/collections or /collections?category=..."
                                    />
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                className="w-full py-4 gold-gradient text-white font-bold rounded-2xl shadow-lg shadow-gold/20 shimmer"
                            >
                                {editingBanner ? "Save Changes" : "Create Banner"}
                            </motion.button>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Bulk Update Modal */}
            <AnimatePresence>
                {showBulkUpdateModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-zinc-50 border border-gold/20 w-full max-w-md rounded-[40px] p-6 md:p-10 relative shadow-2xl"
                        >
                            <button
                                type="button"
                                onClick={() => { setShowBulkUpdateModal(false); setBulkUpdateValue(''); }}
                                className="absolute top-6 md:top-8 right-6 md:right-8 text-charcoal/20 hover:text-charcoal transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-2xl font-serif mb-6 text-gold">Bulk Update Products</h2>
                            <div className="space-y-4 mb-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">Select Attribute to Update</label>
                                    <select
                                        value={bulkUpdateType}
                                        onChange={(e) => {
                                            setBulkUpdateType(e.target.value);
                                            setBulkUpdateValue('');
                                        }}
                                        className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-charcoal"
                                    >
                                        <option value="category">Category</option>
                                        <option value="price">Price</option>
                                        <option value="weight">Weight / Volume</option>
                                        <option value="discount">Discount (%)</option>
                                        <option value="material">Material / Concentration</option>
                                        <option value="priceOnRequest">Price on Request</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-charcoal/40">New Value</label>
                                    {bulkUpdateType === 'category' ? (
                                        <select
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-charcoal"
                                            value={bulkUpdateValue}
                                            onChange={(e) => setBulkUpdateValue(e.target.value)}
                                        >
                                            <option value="">Select Target Category...</option>
                                            {categories.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.parentId ? "— " : ""}{c.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : bulkUpdateType === 'priceOnRequest' ? (
                                        <select
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-charcoal"
                                            value={bulkUpdateValue}
                                            onChange={(e) => setBulkUpdateValue(e.target.value)}
                                        >
                                            <option value="">Select Option...</option>
                                            <option value="true">Enable Exclusive Pricing</option>
                                            <option value="false">Disable Exclusive Pricing</option>
                                        </select>
                                    ) : (
                                        <input
                                            type={bulkUpdateType === 'price' || bulkUpdateType === 'discount' ? 'number' : 'text'}
                                            className="w-full bg-white border border-gold/10 rounded-2xl p-4 focus:border-gold outline-none text-charcoal"
                                            value={bulkUpdateValue}
                                            onChange={(e) => setBulkUpdateValue(e.target.value)}
                                            placeholder={`Enter new ${bulkUpdateType}`}
                                        />
                                    )}
                                </div>
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleBulkUpdate}
                                disabled={loading || String(bulkUpdateValue).trim() === ""}
                                className="w-full py-4 gold-gradient text-white font-bold rounded-2xl shadow-lg shadow-gold/20 disabled:opacity-50"
                            >
                                {loading ? "Updating..." : "Update Selected"}
                            </motion.button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Mobile Bottom Navigation */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gold/10 px-3 py-2 flex justify-around items-center shadow-[0_-10px_25px_rgba(0,0,0,0.05)]">
                {[
                    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
                    { id: 'orders', label: 'Orders', icon: CreditCard, badge: orderCounts.cod_pending > 0 ? orderCounts.cod_pending : undefined },
                    { id: 'products', label: 'Products', icon: ShoppingBag },
                    { id: 'carts', label: 'Carts', icon: ShoppingCart },
                    { id: 'categories', label: 'Cats', icon: Grid },
                    { id: 'settings', label: 'Store', icon: Bell }
                ].map(item => (
                    <button
                        key={item.id}
                        onClick={() => { setActiveTab(item.id); window.scrollTo(0,0); }}
                        className={`flex flex-col items-center gap-0.5 transition-all relative ${activeTab === item.id ? 'text-gold' : 'text-charcoal/40'}`}
                    >
                        <div className="relative">
                            <item.icon size={19} className={activeTab === item.id ? 'scale-110' : ''} />
                            {item.badge && (
                                <span className="absolute -top-1.5 -right-2 w-4 h-4 bg-amber-500 text-white rounded-full text-[9px] font-black flex items-center justify-center">
                                    {item.badge}
                                </span>
                            )}
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-wider">{item.label}</span>
                    </button>
                ))}
                <button onClick={handleLogout} className="flex flex-col items-center gap-0.5 text-red-400">
                    <LogOut size={19} />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Exit</span>
                </button>
            </div>

            {/* Category Fragrance Manager Modal */}
            <AnimatePresence>
                {isCategoryFragranceModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-white border border-gold/30 w-full max-w-2xl rounded-[32px] p-6 md:p-8 relative shadow-2xl max-h-[90vh] overflow-y-auto"
                        >
                            <button
                                type="button"
                                onClick={() => setIsCategoryFragranceModalOpen(false)}
                                className="absolute top-6 right-6 text-charcoal/40 hover:text-gold transition-colors p-2"
                            >
                                <X size={20} />
                            </button>

                            <div className="mb-6">
                                <span className="px-3 py-1 bg-gold/10 text-gold font-bold text-[10px] uppercase tracking-widest rounded-full">
                                    Bulk Category Manager
                                </span>
                                <h2 className="text-2xl font-serif font-bold text-charcoal mt-1">
                                    Category Fragrance Options & Prices
                                </h2>
                                <p className="text-xs text-charcoal/50">
                                    Turn ON/OFF fragrance options and set default sizes & prices for all products in a specific category.
                                </p>
                            </div>

                            <div className="space-y-6">
                                {/* Category Selector */}
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-charcoal/60">Select Target Category</label>
                                    <select
                                        value={selectedCategoryForFragrance}
                                        onChange={(e) => setSelectedCategoryForFragrance(e.target.value)}
                                        className="w-full bg-zinc-50 border border-gold/20 rounded-2xl p-4 text-sm font-bold text-charcoal outline-none focus:border-gold"
                                    >
                                        <option value="">— Select a Category —</option>
                                        {categories.map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.parentId ? `└— ${c.name}` : c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Master Enable Toggle */}
                                <div className="p-4 bg-gold/5 border border-gold/20 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-charcoal">Enable Fragrance Options in Category</p>
                                        <p className="text-[10px] text-charcoal/50">Master switch to turn ON/OFF for all items in this category</p>
                                    </div>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={categoryFragranceOptions.enabled}
                                            onChange={(e) => setCategoryFragranceOptions({ ...categoryFragranceOptions, enabled: e.target.checked })}
                                            className="w-5 h-5 rounded text-gold focus:ring-gold"
                                        />
                                        <span className="text-xs font-bold text-gold uppercase">{categoryFragranceOptions.enabled ? 'ON' : 'OFF'}</span>
                                    </label>
                                </div>

                                {categoryFragranceOptions.enabled && (
                                    <div className="space-y-4">
                                        {/* Attar Configuration */}
                                        <div className="bg-zinc-50 p-4 rounded-2xl border border-gold/15 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-charcoal uppercase tracking-wider">
                                                    💧 Attar (Pure raw without alcohol)
                                                </span>
                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={categoryFragranceOptions.attar?.enabled !== false}
                                                        onChange={(e) => setCategoryFragranceOptions({
                                                            ...categoryFragranceOptions,
                                                            attar: { ...categoryFragranceOptions.attar, enabled: e.target.checked }
                                                        })}
                                                        className="rounded text-gold focus:ring-gold"
                                                    />
                                                    <span className="text-[10px] font-bold text-charcoal/60">Enable Attar</span>
                                                </label>
                                            </div>
                                            {categoryFragranceOptions.attar?.enabled !== false && (
                                                <div className="grid grid-cols-3 gap-3">
                                                    {['3ml', '6ml', '12ml'].map((size) => (
                                                        <div key={size} className="space-y-1">
                                                            <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                <span>{size} (₹)</span>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={categoryFragranceOptions.attar?.[size]?.enabled !== false}
                                                                    onChange={(e) => setCategoryFragranceOptions({
                                                                        ...categoryFragranceOptions,
                                                                        attar: {
                                                                            ...categoryFragranceOptions.attar,
                                                                            [size]: {
                                                                                ...categoryFragranceOptions.attar?.[size],
                                                                                enabled: e.target.checked,
                                                                                price: categoryFragranceOptions.attar?.[size]?.price || 0
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="rounded text-gold focus:ring-gold"
                                                                />
                                                            </div>
                                                            <input
                                                                type="number"
                                                                value={categoryFragranceOptions.attar?.[size]?.price ?? 0}
                                                                disabled={categoryFragranceOptions.attar?.[size]?.enabled === false}
                                                                onChange={(e) => setCategoryFragranceOptions({
                                                                    ...categoryFragranceOptions,
                                                                    attar: {
                                                                        ...categoryFragranceOptions.attar,
                                                                        [size]: {
                                                                            ...categoryFragranceOptions.attar?.[size],
                                                                            price: Number(e.target.value)
                                                                        }
                                                                    }
                                                                })}
                                                                className="w-full bg-white border border-gold/10 rounded-xl p-2 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Perfume Configuration */}
                                        <div className="bg-zinc-50 p-4 rounded-2xl border border-gold/15 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-charcoal uppercase tracking-wider">
                                                    💨 Perfume (35% Concentrated)
                                                </span>
                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={categoryFragranceOptions.perfume?.enabled !== false}
                                                        onChange={(e) => setCategoryFragranceOptions({
                                                            ...categoryFragranceOptions,
                                                            perfume: { ...categoryFragranceOptions.perfume, enabled: e.target.checked }
                                                        })}
                                                        className="rounded text-gold focus:ring-gold"
                                                    />
                                                    <span className="text-[10px] font-bold text-charcoal/60">Enable Perfume</span>
                                                </label>
                                            </div>
                                            {categoryFragranceOptions.perfume?.enabled !== false && (
                                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                                    {['10-15ml', '20-25ml', '30ml', '50-60ml', '100ml'].map((size) => (
                                                        <div key={size} className="space-y-1">
                                                            <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                <span>{size} (₹)</span>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={categoryFragranceOptions.perfume?.[size]?.enabled !== false}
                                                                    onChange={(e) => setCategoryFragranceOptions({
                                                                        ...categoryFragranceOptions,
                                                                        perfume: {
                                                                            ...categoryFragranceOptions.perfume,
                                                                            [size]: {
                                                                                ...categoryFragranceOptions.perfume?.[size],
                                                                                enabled: e.target.checked,
                                                                                price: categoryFragranceOptions.perfume?.[size]?.price || 0
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="rounded text-gold focus:ring-gold"
                                                                />
                                                            </div>
                                                            <input
                                                                type="number"
                                                                value={categoryFragranceOptions.perfume?.[size]?.price ?? 0}
                                                                disabled={categoryFragranceOptions.perfume?.[size]?.enabled === false}
                                                                onChange={(e) => setCategoryFragranceOptions({
                                                                    ...categoryFragranceOptions,
                                                                    perfume: {
                                                                        ...categoryFragranceOptions.perfume,
                                                                        [size]: {
                                                                            ...categoryFragranceOptions.perfume?.[size],
                                                                            price: Number(e.target.value)
                                                                        }
                                                                    }
                                                                })}
                                                                className="w-full bg-white border border-gold/10 rounded-xl p-2 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons for Category Modal */}
                                <div className="pt-2 flex gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsCategoryFragranceModalOpen(false)}
                                        className="flex-1 py-4 border border-gold/20 text-charcoal font-bold rounded-2xl text-xs hover:bg-gold/5 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleApplyCategoryFragranceOptions}
                                        disabled={loading}
                                        className="flex-2 py-4 gold-gradient text-white font-bold rounded-2xl text-xs shadow-lg shadow-gold/20 hover:shadow-xl transition-all disabled:opacity-50 shimmer uppercase tracking-wider"
                                    >
                                        {loading ? 'Applying...' : 'Apply to Category'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Global Fragrance Price Master Modal */}
            <AnimatePresence>
                {isGlobalFragranceModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-white border-2 border-gold w-full max-w-2xl rounded-[32px] p-6 md:p-8 relative shadow-2xl max-h-[90vh] overflow-y-auto"
                        >
                            <button
                                type="button"
                                onClick={() => setIsGlobalFragranceModalOpen(false)}
                                className="absolute top-6 right-6 text-charcoal/40 hover:text-gold transition-colors p-2"
                            >
                                <X size={20} />
                            </button>

                            <div className="mb-6">
                                <span className="px-3 py-1 gold-gradient text-white font-bold text-[10px] uppercase tracking-widest rounded-full shadow-md">
                                    Global Master Control
                                </span>
                                <h2 className="text-2xl font-serif font-bold text-charcoal mt-2">
                                    Global Fragrance Price Master
                                </h2>
                                <p className="text-xs text-charcoal/60">
                                    Setting prices here will update variant prices for <strong>ALL Perfumes & Attars across the ENTIRE store</strong>.
                                </p>
                            </div>

                            <div className="space-y-6">
                                {/* Master Enable Toggle */}
                                <div className="p-4 bg-gold/10 border border-gold/30 rounded-2xl flex items-center justify-between shadow-xs">
                                    <div>
                                        <p className="text-sm font-bold text-charcoal">Enable Fragrance Options Store-Wide</p>
                                        <p className="text-[10px] text-charcoal/60">Master switch for all perfumes & attars in store</p>
                                    </div>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={globalFragranceOptions.enabled}
                                            onChange={(e) => setGlobalFragranceOptions({ ...globalFragranceOptions, enabled: e.target.checked })}
                                            className="w-5 h-5 rounded text-gold focus:ring-gold"
                                        />
                                        <span className="text-xs font-bold text-gold uppercase">{globalFragranceOptions.enabled ? 'ON' : 'OFF'}</span>
                                    </label>
                                </div>

                                {globalFragranceOptions.enabled && (
                                    <div className="space-y-4">
                                        {/* Attar Configuration */}
                                        <div className="bg-luxury-white p-4 rounded-2xl border border-gold/20 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                                                    💧 Global Attar Prices (Pure raw without alcohol)
                                                </span>
                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={globalFragranceOptions.attar?.enabled !== false}
                                                        onChange={(e) => setGlobalFragranceOptions({
                                                            ...globalFragranceOptions,
                                                            attar: { ...globalFragranceOptions.attar, enabled: e.target.checked }
                                                        })}
                                                        className="rounded text-gold focus:ring-gold"
                                                    />
                                                    <span className="text-[10px] font-bold text-charcoal/60">Enable Attar</span>
                                                </label>
                                            </div>
                                            {globalFragranceOptions.attar?.enabled !== false && (
                                                <div className="grid grid-cols-3 gap-3">
                                                    {['3ml', '6ml', '12ml'].map((size) => (
                                                        <div key={size} className="space-y-1">
                                                            <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                <span>{size} (₹)</span>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={globalFragranceOptions.attar?.[size]?.enabled !== false}
                                                                    onChange={(e) => setGlobalFragranceOptions({
                                                                        ...globalFragranceOptions,
                                                                        attar: {
                                                                            ...globalFragranceOptions.attar,
                                                                            [size]: {
                                                                                ...globalFragranceOptions.attar?.[size],
                                                                                enabled: e.target.checked,
                                                                                price: globalFragranceOptions.attar?.[size]?.price || 0
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="rounded text-gold focus:ring-gold"
                                                                />
                                                            </div>
                                                            <input
                                                                type="number"
                                                                value={globalFragranceOptions.attar?.[size]?.price ?? 0}
                                                                disabled={globalFragranceOptions.attar?.[size]?.enabled === false}
                                                                onChange={(e) => setGlobalFragranceOptions({
                                                                    ...globalFragranceOptions,
                                                                    attar: {
                                                                        ...globalFragranceOptions.attar,
                                                                        [size]: {
                                                                            ...globalFragranceOptions.attar?.[size],
                                                                            price: Number(e.target.value)
                                                                        }
                                                                    }
                                                                })}
                                                                className="w-full bg-white border border-gold/20 rounded-xl p-2.5 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Perfume Configuration */}
                                        <div className="bg-luxury-white p-4 rounded-2xl border border-gold/20 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                                                    💨 Global Perfume Prices (35% Concentrated)
                                                </span>
                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={globalFragranceOptions.perfume?.enabled !== false}
                                                        onChange={(e) => setGlobalFragranceOptions({
                                                            ...globalFragranceOptions,
                                                            perfume: { ...globalFragranceOptions.perfume, enabled: e.target.checked }
                                                        })}
                                                        className="rounded text-gold focus:ring-gold"
                                                    />
                                                    <span className="text-[10px] font-bold text-charcoal/60">Enable Perfume</span>
                                                </label>
                                            </div>
                                            {globalFragranceOptions.perfume?.enabled !== false && (
                                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                                    {['10-15ml', '20-25ml', '30ml', '50-60ml', '100ml'].map((size) => (
                                                        <div key={size} className="space-y-1">
                                                            <div className="flex justify-between items-center text-[10px] font-bold text-charcoal/60">
                                                                <span>{size} (₹)</span>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={globalFragranceOptions.perfume?.[size]?.enabled !== false}
                                                                    onChange={(e) => setGlobalFragranceOptions({
                                                                        ...globalFragranceOptions,
                                                                        perfume: {
                                                                            ...globalFragranceOptions.perfume,
                                                                            [size]: {
                                                                                ...globalFragranceOptions.perfume?.[size],
                                                                                enabled: e.target.checked,
                                                                                price: globalFragranceOptions.perfume?.[size]?.price || 0
                                                                            }
                                                                        }
                                                                    })}
                                                                    className="rounded text-gold focus:ring-gold"
                                                                />
                                                            </div>
                                                            <input
                                                                type="number"
                                                                value={globalFragranceOptions.perfume?.[size]?.price ?? 0}
                                                                disabled={globalFragranceOptions.perfume?.[size]?.enabled === false}
                                                                onChange={(e) => setGlobalFragranceOptions({
                                                                    ...globalFragranceOptions,
                                                                    perfume: {
                                                                        ...globalFragranceOptions.perfume,
                                                                        [size]: {
                                                                            ...globalFragranceOptions.perfume?.[size],
                                                                            price: Number(e.target.value)
                                                                        }
                                                                    }
                                                                })}
                                                                className="w-full bg-white border border-gold/20 rounded-xl p-2.5 text-xs font-serif font-bold text-charcoal focus:border-gold outline-none"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Action Button */}
                                <div className="pt-2 flex gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsGlobalFragranceModalOpen(false)}
                                        className="flex-1 py-4 border border-gold/20 text-charcoal font-bold rounded-2xl text-xs hover:bg-gold/5 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleApplyGlobalFragranceOptions}
                                        disabled={loading}
                                        className="flex-2 py-4 gold-gradient text-white font-bold rounded-2xl text-xs shadow-lg shadow-gold/20 hover:shadow-xl transition-all disabled:opacity-50 shimmer uppercase tracking-wider"
                                    >
                                        {loading ? 'Updating Store-Wide...' : 'Apply Store-Wide to All Products'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Real-time Order Toast Notifications */}
            <div className="fixed bottom-24 md:bottom-8 right-6 z-[200] space-y-4 max-w-sm w-full pointer-events-none font-sans">
                <AnimatePresence>
                    {notifications.map((notif) => (
                        <motion.div
                            key={notif.id}
                            initial={{ opacity: 0, x: 50, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 50, scale: 0.9 }}
                            className="bg-charcoal border border-gold/20 p-5 rounded-2xl shadow-2xl flex gap-4 pointer-events-auto items-start relative overflow-hidden text-left"
                            style={{ background: 'linear-gradient(135deg, #1A1A1A 0%, #2A2A2A 100%)' }}
                        >
                            {/* Gold accent line at the left */}
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gold" />
                            
                            <div className="w-10 h-10 bg-gold/10 border border-gold/20 rounded-xl flex items-center justify-center shrink-0">
                                <Bell className="text-gold animate-bounce" size={20} />
                            </div>
                            
                            <div className="flex-grow min-w-0 pr-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-gold mb-1">New Order Received</h4>
                                <p className="text-xs text-white/90 font-medium leading-relaxed">{notif.message}</p>
                                <button
                                    onClick={() => {
                                        const found = orders.find(o => o.id === notif.orderId);
                                        if (found) {
                                            setSelectedOrderForDetails(found);
                                        } else {
                                            setActiveTab('orders');
                                            setOrderSearchQuery(notif.orderId);
                                            setOrderFilter('all');
                                        }
                                        setNotifications(prev => prev.filter(n => n.id !== notif.id));
                                    }}
                                    className="mt-2 text-[9px] font-bold text-gold uppercase tracking-wider hover:underline cursor-pointer"
                                >
                                    View Full Details
                                </button>
                            </div>
                            
                            <button
                                onClick={() => setNotifications(prev => prev.filter(n => n.id !== notif.id))}
                                className="text-white/20 hover:text-white transition-colors"
                            >
                                <X size={14} />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Order Details Modal */}
            <OrderDetailsModal
                isOpen={!!selectedOrderForDetails}
                onClose={() => setSelectedOrderForDetails(null)}
                order={selectedOrderForDetails}
                onOrderUpdated={(updated) => {
                    setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
                    setSelectedOrderForDetails(updated);
                }}
                onOrderDeleted={(deletedId) => {
                    setOrders(prev => prev.filter(o => o.id !== deletedId));
                    setSelectedOrderForDetails(null);
                }}
            />
        </div>
    );
}
