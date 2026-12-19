import { useState, useEffect, FormEvent } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { doc, getDoc, collection, query, where, limit, getDocs, addDoc, updateDoc, increment } from 'firebase/firestore';
import DriveImage from '../components/DriveImage';
import ProductCard from '../components/ProductCard';
import ShippingModal, { AddressData } from '../components/ShippingModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { isFragranceProduct, getFragrancePricing } from '../utils/fragranceHelpers';
import { getProductImages } from '../utils/productImageHelper';
import { LOCAL_EXTRA_PRODUCTS } from '../utils/featuredLocalProducts';
import { checkoutWithRazorpay } from '../utils/razorpay';
import { shareProductDirectly } from '../utils/shareUtils';
import { Share2, Maximize2, X, Plus, Minus, Check } from 'lucide-react';

const LIMITED_EDITION_FAQS = [
  {
    q: 'How do I choose this fragrance?',
    a: "Read the fragrance profile and notes above. For personal guidance, contact Aaditya's Aura on WhatsApp before ordering.",
  },
  {
    q: 'Is Cash on Delivery available?',
    a: 'Yes, Cash on Delivery (COD) is available across India, alongside secure online payments via Razorpay (UPI, Cards & NetBanking).',
  },
  {
    q: 'How long does delivery take?',
    a: 'Orders are dispatched within 24–48 hours and typically arrive in 3–5 business days across India.',
  },
  {
    q: 'What is the return or replacement policy?',
    a: 'If your bottle arrives damaged or with any transit issue, share an unboxing video on WhatsApp within 48 hours for a free replacement.',
  },
];

const LIMITED_EDITION_STORY = [
  {
    step: '01 · OPENING',
    title: 'Sun-Ripened Wild Cherry & Bergamot',
    desc: 'Crisp, luminous botanicals and wild cherry greet you on the very first spray with bright, regal energy.',
  },
  {
    step: '02 · HEART',
    title: 'Velvet Crimson Rose & Orchid',
    desc: 'A lush floral heart of crimson rose petals, blush peony, and exotic orchid unfolds with timeless grace.',
  },
  {
    step: '03 · DRY-DOWN',
    title: 'Warm Golden Amber & Sandalwood',
    desc: 'Creamy sandalwood, golden amber, and soft white musk leave a captivating, 12+ hour signature trail.',
  },
];

const FRAGRANCE_TYPES = [
  { id: 'attar', label: 'Pure Attar (Alcohol-Free)' },
  { id: 'perfume', label: 'Luxury Perfume (EDP)' },
];

const FRAGRANCE_SIZES = ['6ml', '12ml', '30ml', '50ml', '100ml'];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem, openCart, wishlist, toggleWishlist, showToast } = useCart();

  const [product, setProduct] = useState<any>(null);
  const [categoryName, setCategoryName] = useState<string>('Collection');
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  const [qty, setQty] = useState(1);
  const [fragType, setFragType] = useState<'attar' | 'perfume'>('attar');
  const [fragSize, setFragSize] = useState<string>('12ml');

  const [isShippingOpen, setIsShippingOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccessId, setOrderSuccessId] = useState<string | null>(null);
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [restockNotice, setRestockNotice] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setLoading(true);
      setActiveImage(0);
      setQty(1);
      setRestockNotice(false);
      try {
        const snap = await getDoc(doc(db, 'products', id));
        const localMatch = LOCAL_EXTRA_PRODUCTS.find((p) => p.id === id);

        if (!snap.exists()) {
          if (localMatch) {
            setProduct(localMatch);
            setCategoryName(localMatch.categoryName || 'Silver');
            setLoading(false);
            return;
          }
          navigate('/collections');
          return;
        }
        const data = { id: snap.id, ...snap.data() } as any;
        setProduct(data);

        if (data.categoryName) {
          setCategoryName(data.categoryName);
        }
        if (data.categoryId) {
          if (!data.categoryName) {
            const catSnap = await getDoc(doc(db, 'categories', data.categoryId));
            if (catSnap.exists()) {
              setCategoryName(catSnap.data().name || 'Collection');
            }
          }
          const relQ = query(
            collection(db, 'products'),
            where('categoryId', '==', data.categoryId),
            limit(5)
          );
          const relSnap = await getDocs(relQ);
          setRelated(
            relSnap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((p) => p.id !== data.id)
              .slice(0, 4)
          );
        }
      } catch (err) {
        console.error('Error loading product:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    window.scrollTo(0, 0);
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="max-w-[1180px] mx-auto px-5 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-9 animate-pulse">
          <div className="bg-[#f5f5f5] min-h-[460px] rounded-[14px]" />
          <div className="space-y-4 py-4">
            <div className="h-9 bg-[#f5f5f5] w-3/4 rounded" />
            <div className="h-7 bg-[#f5f5f5] w-1/3 rounded" />
            <div className="h-24 bg-[#f5f5f5] w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const isFrag = isFragranceProduct(product);
  const fragPricing = isFrag ? getFragrancePricing(product) : null;
  const typeOptions: Record<string, any> = fragPricing ? fragPricing[fragType]?.options || {} : {};
  const availableSizes = Object.entries(typeOptions)
    .filter(([, v]) => v?.enabled)
    .map(([k, v]) => ({ key: k, ...v }));
  const currentFragOpt =
    typeOptions[fragSize] || availableSizes[0] || null;
  const activePrice = Number(currentFragOpt?.price ?? fragPricing?.overallMinPrice ?? product.price ?? 0);
  const originalPrice = Number(currentFragOpt?.mrp ?? fragPricing?.overallMinMrp ?? product.originalPrice ?? product.mrp ?? 0);
  const hasSale = originalPrice > activePrice && activePrice > 0;
  const offPct = hasSale ? Math.round((1 - activePrice / originalPrice) * 100) : 0;
  const images: string[] = getProductImages(product);
  const isSaved = wishlist.includes(product.id);
  const isLimitedEdition =
    product.id === 'FzuHzrqhOZOWaMs72hgY' ||
    /^limited edition$/i.test(String(product.title || '').trim());
  const isRestockingSoon = product.id === 'FzuHzrqhOZOWaMs72hgY';

  const handleCheckPin = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pinCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPinStatus({ ok: false, msg: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }
    setPinStatus({
      ok: true,
      msg: `Express delivery available to ${cleaned} · Estimated 3–5 business days (COD & Free Shipping eligible).`,
    });
  };

  const selectedVariantObj = isFrag
    ? {
        type: fragType === 'attar' ? 'Pure Attar' : 'Luxury Perfume',
        size: currentFragOpt?.ml || fragSize,
        price: activePrice,
      }
    : null;

  const handleAddToCart = async () => {
    if (isRestockingSoon) {
      setRestockNotice(true);
      showToast('Restocking Soon');
      return;
    }
    const itemTitle = isFrag
      ? `${product.title} (${selectedVariantObj!.type} • ${fragSize})`
      : product.title;

    await addItem({
      productId: product.id,
      title: itemTitle,
      price: activePrice,
      imageUrl: images[0] || '',
      qty,
      size: isFrag ? fragSize : null,
      type: isFrag ? selectedVariantObj!.type : null,
      category: categoryName,
      codPrice: product.codPrice,
    });
    openCart();
  };

  const handleBuyNow = () => {
    if (isRestockingSoon) {
      setRestockNotice(true);
      showToast('Restocking Soon');
      return;
    }
    setOrderSuccessId(null);
    setIsShippingOpen(true);
  };

  const handleShippingSubmit = async (addressData: AddressData) => {
    setIsSubmitting(true);
    const emailToSave = addressData.email || user?.email || 'guest@aadityaaura.com';
    const baseTotal = activePrice * qty;
    const codFee = addressData.paymentMethod === 'cod' ? 50 : 0;
    const finalTotal = addressData.finalAmount ?? (baseTotal + codFee);
    const itemTitle = isFrag
      ? `${product.title} (${selectedVariantObj!.type} • ${fragSize})`
      : product.title;

    const orderItem = {
      productId: product.id,
      productTitle: itemTitle,
      price: activePrice,
      imageUrl: images[0] || '',
      quantity: qty,
      type: selectedVariantObj?.type || null,
      size: selectedVariantObj?.size || null,
    };

    if (addressData.paymentMethod === 'cod') {
      const codPaymentId = `COD_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      try {
        const orderRef = await addDoc(collection(db, 'orders'), {
          userId: user?.uid || 'guest',
          userEmail: emailToSave,
          userName: addressData.fullName,
          userPhone: addressData.phone,
          paymentId: codPaymentId,
          paymentMethod: 'cod',
          shippingAddress: addressData,
          selectedVariant: selectedVariantObj,
          promoCode: addressData.promoCode || null,
          promoDiscount: addressData.promoDiscount || 0,
          originalAmount: baseTotal,
          items: [orderItem],
          totalAmount: finalTotal,
          status: 'Pending (Cash on Delivery)',
          createdAt: new Date().toISOString(),
        });
        setOrderSuccessId(orderRef.id);
        if (addressData.promoCode === 'AURA') {
          updateDoc(doc(db, 'products', 'FzuHzrqhOZOWaMs72hgY'), { auraRedeemCount: increment(1) }).catch(() => {});
        }
        showToast('Order placed successfully!');
      } catch (err) {
        console.error('Error placing COD order:', err);
        showToast('Failed to place order');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    checkoutWithRazorpay({
      amount: finalTotal,
      description: `Order for ${itemTitle} (x${qty})${addressData.promoCode ? ` [${addressData.promoCode}]` : ''}`,
      userEmail: emailToSave,
      userName: addressData.fullName,
      userPhone: addressData.phone,
      onSuccess: async (paymentId) => {
        try {
          const orderRef = await addDoc(collection(db, 'orders'), {
            userId: user?.uid || 'guest',
            userEmail: emailToSave,
            userName: addressData.fullName,
            userPhone: addressData.phone,
            paymentId,
            paymentMethod: 'online',
            shippingAddress: addressData,
            selectedVariant: selectedVariantObj,
            promoCode: addressData.promoCode || null,
            promoDiscount: addressData.promoDiscount || 0,
            originalAmount: baseTotal,
            items: [orderItem],
            totalAmount: finalTotal,
            status: 'Paid / Processing',
            createdAt: new Date().toISOString(),
          });
          setOrderSuccessId(orderRef.id);
          if (addressData.promoCode === 'AURA') {
            updateDoc(doc(db, 'products', 'FzuHzrqhOZOWaMs72hgY'), { auraRedeemCount: increment(1) }).catch(() => {});
          }
          showToast('Payment successful!');
        } catch (err) {
          console.error('Error saving paid order:', err);
        } finally {
          setIsSubmitting(false);
        }
      },
      onDismiss: () => setIsSubmitting(false),
    });
  };

  return (
    <div className="max-w-[1180px] mx-auto px-5 pt-4 pb-28 sm:pb-16">
      {/* Breadcrumb */}
      <div className="text-[13px] text-[#6b6b6b] mb-4">
        <Link to="/" className="hover:text-[#ff6900]">
          Home
        </Link>{' '}
        /{' '}
        <Link
          to={product.categoryId ? `/collections?category=${product.categoryId}` : '/collections'}
          className="hover:text-[#ff6900]"
        >
          {categoryName}
        </Link>{' '}
        / <span className="text-[#0a0a0a] font-medium">{product.title}</span>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-8 md:gap-10">
        {/* Gallery */}
        <div>
          <div className="relative rounded-[10px] overflow-hidden bg-[#f8f6f2] aspect-square max-h-[560px] w-full group">
            {images[activeImage] ? (
              <div className="absolute inset-0">
                <DriveImage
                  src={images[activeImage]}
                  alt={product.title}
                  className="w-full h-full object-cover object-center"
                  priority={true}
                />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#ff9a44] to-[#d44b00] text-white font-bold uppercase">
                {product.title}
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsZoomed(true)}
              aria-label="Zoom image"
              className="absolute bottom-3 right-3 z-10 bg-white/90 hover:bg-white text-[#0a0a0a] p-2.5 rounded-full shadow cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 mt-3.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`w-[84px] h-[84px] rounded-[10px] overflow-hidden shrink-0 cursor-pointer border-0 p-0 ${
                    activeImage === idx ? 'ring-[3px] ring-[#0a0a0a]' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <DriveImage src={img} alt="" className="w-full h-full object-cover bg-[#f8f6f2]" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 className="text-[clamp(26px,4vw,42px)] font-extrabold tracking-[-0.01em] text-[#0a0a0a] leading-tight">
            {product.title}
          </h1>

          <div className="flex items-center gap-3 my-4 flex-wrap">
            {product.priceOnRequest ? (
              <span className="text-[24px] font-extrabold text-[#0a0a0a]">Discover Price</span>
            ) : (
              <>
                <span className="text-[26px] font-extrabold text-[#0a0a0a]">
                  ₹{activePrice.toLocaleString('en-IN')}
                </span>
                {hasSale && (
                  <>
                    <span className="text-[#6b6b6b] line-through text-[16px]">
                      ₹{originalPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="bg-[#ff6900] text-white text-[12px] font-extrabold px-2.5 py-1 rounded-[20px]">
                      -{offPct}%
                    </span>
                    {(product.promoCode === 'AURA' || product.id === 'FzuHzrqhOZOWaMs72hgY') && (
                      <span className="bg-[#0a0a0a] text-white text-[11px] font-extrabold px-2.5 py-1 rounded-[20px] uppercase tracking-wider">
                        Grab It
                      </span>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {(product.promoCode === 'AURA' || product.id === 'FzuHzrqhOZOWaMs72hgY') && (() => {
            const used = Number(product.auraRedeemCount || 0);
            const left = Math.max(0, 51 - used);
            if (left === 0) {
              return (
                <div className="mb-4 inline-flex items-center gap-2 bg-zinc-100 border border-zinc-300 text-zinc-800 text-[12px] font-bold px-3.5 py-2 rounded-xl">
                  <span>⏳ All 51/51 <strong className="underline">AURA</strong> code redemptions have been claimed — Offer ended!</span>
                </div>
              );
            }
            return (
              <div className="mb-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-300 text-amber-900 text-[12px] font-bold px-3.5 py-2 rounded-xl">
                <span>
                  🔥 Use code <strong className="underline">AURA</strong> at checkout for 23% extra OFF —{' '}
                  <strong>Only {left} of 51 left!</strong> ({used} redeemed)
                </span>
              </div>
            );
          })()}

          <div className="flex items-center gap-2.5 flex-wrap text-[#6b6b6b] text-[14px]">
            <span>{categoryName}</span>
            {(isLimitedEdition || String(product.gender || '').toLowerCase() === 'unisex') && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.08em] bg-[#faf8f4] border border-[#e2d8c8] text-[#0a0a0a]">
                Unisex · For Him &amp; Her
              </span>
            )}
          </div>

          {product.description && (
            <div className="mt-4 max-w-[480px]">
              <p
                className={`text-[#6b6b6b] leading-[1.7] text-[15px] whitespace-pre-line ${
                  descExpanded ? '' : 'line-clamp-3'
                }`}
              >
                {product.description}
              </p>
              {String(product.description).length > 140 && (
                <button
                  type="button"
                  onClick={() => setDescExpanded((v) => !v)}
                  className="mt-1.5 text-[13px] font-bold text-[#0a0a0a] hover:text-[#ff6900] underline cursor-pointer bg-transparent border-0 p-0"
                >
                  {descExpanded ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>
          )}

          {isLimitedEdition && (
            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <div className="bg-[#faf8f4] border border-[#e9e4dc] rounded-[10px] p-3.5">
                <div className="text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#0a0a0a]">
                  THE EXPERIENCE
                </div>
                <p className="text-[12px] text-[#6b6b6b] mt-1 leading-relaxed">
                  Opening, heart and dry-down fragrance journey.
                </p>
              </div>
              <div className="bg-[#faf8f4] border border-[#e9e4dc] rounded-[10px] p-3.5">
                <div className="text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#0a0a0a]">
                  THE PRESENTATION
                </div>
                <p className="text-[12px] text-[#6b6b6b] mt-1 leading-relaxed">
                  Premium bottle styling made to stand out.
                </p>
              </div>
              <div className="bg-[#faf8f4] border border-[#e9e4dc] rounded-[10px] p-3.5">
                <div className="text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#0a0a0a]">
                  DELIVERY
                </div>
                <p className="text-[12px] text-[#6b6b6b] mt-1 leading-relaxed">
                  Pan-India delivery options at checkout.
                </p>
              </div>
              <div className="bg-[#faf8f4] border border-[#e9e4dc] rounded-[10px] p-3.5">
                <div className="text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#0a0a0a]">
                  PAYMENT
                </div>
                <p className="text-[12px] text-[#6b6b6b] mt-1 leading-relaxed">
                  Cash on Delivery and online payment options.
                </p>
              </div>
            </div>
          )}

          {/* Fragrance Variant Selector */}
          {isFrag && (
            <div className="mt-5">
              <div className="font-bold text-[14px] mb-2">Select Type</div>
              <div className="flex gap-2.5 flex-wrap mb-4">
                {FRAGRANCE_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFragType(t.id as 'attar' | 'perfume')}
                    className={`px-4 py-2.5 rounded-[8px] font-semibold text-[13px] border cursor-pointer transition-colors ${
                      fragType === t.id
                        ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                        : 'bg-white text-[#0a0a0a] border-[#e6e6e6] hover:border-[#0a0a0a]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="font-bold text-[14px] mb-2">Select Size</div>
              <div className="flex gap-2.5 flex-wrap">
                {(availableSizes.length > 0
                  ? availableSizes.map((s) => ({ key: s.key, label: s.ml || s.sizeName || s.key }))
                  : FRAGRANCE_SIZES.map((s) => ({ key: s, label: s }))
                ).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setFragSize(s.key)}
                    className={`min-w-[54px] px-4 py-2.5 rounded-[8px] font-semibold text-[14px] border cursor-pointer transition-colors ${
                      (currentFragOpt?.ml === s.label || fragSize === s.key)
                        ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                        : 'bg-white text-[#0a0a0a] border-[#e6e6e6] hover:border-[#0a0a0a]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          {!product.priceOnRequest && (
            <div className="inline-flex items-center border border-[#e6e6e6] rounded-[8px] overflow-hidden mt-5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-[44px] h-[46px] bg-white hover:bg-[#f5f5f5] border-0 text-[20px] cursor-pointer"
              >
                −
              </button>
              <span className="w-[48px] text-center font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="w-[44px] h-[46px] bg-white hover:bg-[#f5f5f5] border-0 text-[20px] cursor-pointer"
              >
                +
              </button>
            </div>
          )}

          {/* Actions (Desktop/Tablet — on mobile, sticky bottom bar handles this) */}
          <div className="hidden sm:flex gap-3 my-5 flex-wrap">
            {!product.priceOnRequest ? (
              <>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 min-w-[180px] bg-[#0a0a0a] hover:bg-[#ff6900] text-white border-0 py-4 px-6 rounded-[40px] font-bold uppercase tracking-[0.04em] text-[14px] cursor-pointer transition-colors"
                >
                  Add to cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="flex-1 min-w-[160px] bg-[#ff6900] hover:opacity-90 text-white border-0 py-4 px-6 rounded-[40px] font-bold uppercase tracking-[0.04em] text-[14px] cursor-pointer transition-opacity"
                >
                  Buy now
                </button>
              </>
            ) : (
              <a
                href={`https://wa.me/918469959656?text=${encodeURIComponent(`Hi, I'm interested in ${product.title}`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 text-center bg-[#0a0a0a] hover:bg-[#ff6900] text-white py-4 px-6 rounded-[40px] font-bold uppercase tracking-[0.04em] text-[14px] transition-colors"
              >
                Inquire on WhatsApp
              </a>
            )}
          </div>

          {restockNotice && isRestockingSoon && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#f5d08a] bg-[#fffbeb] px-4 py-3 text-[13px] font-bold text-[#92400e]"
            >
              Restocking Soon — This Limited Edition fragrance is currently being restocked.
            </div>
          )}

          <div className="flex gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`bg-white border px-5 py-3 rounded-[40px] font-bold text-[13px] cursor-pointer transition-colors ${
                isSaved
                  ? 'border-[#ff6900] text-[#ff6900]'
                  : 'border-[#e6e6e6] text-[#0a0a0a] hover:border-[#0a0a0a]'
              }`}
            >
              {isSaved ? '♥ Saved' : '♡ Wishlist'}
            </button>
            <button
              type="button"
              onClick={() => {
                shareProductDirectly({ ...product, price: activePrice });
                showToast('Share link ready');
              }}
              className="bg-white border border-[#e6e6e6] hover:border-[#0a0a0a] text-[#0a0a0a] px-5 py-3 rounded-[40px] font-bold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>

          {isLimitedEdition ? (
            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold text-[#525252]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#0a0a0a]" /> Secure checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#0a0a0a]" /> COD available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#0a0a0a]" /> WhatsApp support
                </span>
              </div>

              <form onSubmit={handleCheckPin} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 px-3.5 py-2.5 text-[13px] bg-white border border-[#e6e6e6] rounded-[8px] text-[#0a0a0a] outline-none focus:border-[#0a0a0a]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.08em] bg-[#faf8f4] hover:bg-[#0a0a0a] hover:text-white text-[#0a0a0a] border border-[#d6cfc4] rounded-[8px] cursor-pointer transition-colors shrink-0"
                >
                  Check Delivery
                </button>
              </form>
              {pinStatus && (
                <p
                  className={`text-[12px] font-medium ${
                    pinStatus.ok ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {pinStatus.msg}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[#6b6b6b] text-[13px] mt-4">
              Free shipping over ₹999 · Hallmarked purity &amp; secure Razorpay / COD checkout
            </p>
          )}
        </div>
      </div>

      {/* Limited Edition Only: Small Story & FAQ Sections */}
      {isLimitedEdition && (
        <div className="mt-14 space-y-14 border-t border-[#e9e4dc] pt-12">
          {/* Story in Three Moments */}
          <section>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <div className="text-[11px] font-extrabold tracking-[0.18em] uppercase text-[#9a7b3e]">
                Discover The Scent
              </div>
              <h2 className="font-serif text-[clamp(26px,4vw,38px)] font-semibold text-[#0a0a0a] mt-2 leading-tight">
                A story in three moments.
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LIMITED_EDITION_STORY.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#faf8f4] border border-[#e9e4dc] rounded-[12px] p-6"
                >
                  <div className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#9a7b3e]">
                    {item.step}
                  </div>
                  <h3 className="text-[17px] font-bold text-[#0a0a0a] mt-2">{item.title}</h3>
                  <p className="text-[14px] text-[#6b6b6b] leading-relaxed mt-2">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Need to Know — FAQ Accordion */}
          <section className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <div className="text-[11px] font-extrabold tracking-[0.18em] uppercase text-[#9a7b3e]">
                Need To Know
              </div>
              <h2 className="font-serif text-[clamp(26px,4vw,38px)] font-semibold text-[#0a0a0a] mt-2 leading-tight">
                Before you make it yours.
              </h2>
            </div>

            <div className="divide-y divide-[#e6e0d6] border-t border-b border-[#e6e0d6]">
              {LIMITED_EDITION_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <span className="text-[15px] sm:text-[16px] font-bold text-[#0a0a0a]">
                        {faq.q}
                      </span>
                      <span className="text-[#9a7b3e] shrink-0">
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="mt-2.5 pr-6 text-[14px] text-[#6b6b6b] leading-relaxed">
                        <p>{faq.a}</p>
                        {idx === 0 && (
                          <a
                            href={`https://wa.me/918469959656?text=${encodeURIComponent(
                              `Hi Aaditya's Aura, I'd like guidance on the Limited Edition fragrance.`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 mt-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#c2410c] hover:underline"
                          >
                            Ask on WhatsApp →
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="text-[26px] font-extrabold mb-6 text-[#0a0a0a]">You may also like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-[22px]">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} categoryName={categoryName} />
            ))}
          </div>
        </div>
      )}

      {/* Zoom Lightbox */}
      {isZoomed && images[activeImage] && (
        <div
          onClick={() => setIsZoomed(false)}
          className="fixed inset-0 z-[300] bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setIsZoomed(false)}
            className="absolute top-5 right-5 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <DriveImage
            src={images[activeImage]}
            alt={product.title}
            className="max-h-[90vh] max-w-[92vw] object-contain rounded-lg"
          />
        </div>
      )}

      {/* Sticky Mobile Bottom Buy Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-[110] bg-white/95 backdrop-blur border-t border-[#e6e6e6] px-4 py-3 flex items-center gap-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
        {!product.priceOnRequest ? (
          <>
            <div className="pr-1 shrink-0">
              <div className="text-[11px] text-[#6b6b6b] font-semibold leading-none">Price</div>
              <div className="text-[16px] font-extrabold text-[#0a0a0a] mt-0.5">
                ₹{(activePrice * qty).toLocaleString('en-IN')}
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 bg-[#0a0a0a] text-white border-0 py-3 px-3 rounded-full font-bold uppercase tracking-wider text-[12px] cursor-pointer"
            >
              Add to Cart
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="flex-1 bg-[#ff6900] text-white border-0 py-3 px-3 rounded-full font-bold uppercase tracking-wider text-[12px] cursor-pointer"
            >
              Buy Now
            </button>
          </>
        ) : (
          <a
            href={`https://wa.me/918469959656?text=${encodeURIComponent(`Hi, I'm interested in ${product.title}`)}`}
            target="_blank"
            rel="noreferrer"
            className="w-full text-center bg-[#0a0a0a] text-white py-3.5 px-5 rounded-full font-bold uppercase tracking-wider text-[13px]"
          >
            Inquire on WhatsApp
          </a>
        )}
      </div>

      <ShippingModal
        isOpen={isShippingOpen}
        onClose={() => {
          setIsShippingOpen(false);
          if (orderSuccessId) setOrderSuccessId(null);
        }}
        onSubmit={handleShippingSubmit}
        isSubmitting={isSubmitting}
        orderSuccessId={orderSuccessId}
        defaultEmail={user?.email || ''}
        defaultName={user?.displayName || ''}
        codAvailable={true}
        price={activePrice * qty}
        codPrice={activePrice * qty + 50}
        selectedVariant={selectedVariantObj}
        isFragrance={isFrag}
      />
    </div>
  );
}
