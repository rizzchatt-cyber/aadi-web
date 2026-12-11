import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { doc, getDoc, collection, query, where, limit, getDocs, addDoc } from 'firebase/firestore';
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
import { Share2, Maximize2, X } from 'lucide-react';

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

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setLoading(true);
      setActiveImage(0);
      setQty(1);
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

  const selectedVariantObj = isFrag
    ? {
        type: fragType === 'attar' ? 'Pure Attar' : 'Luxury Perfume',
        size: currentFragOpt?.ml || fragSize,
        price: activePrice,
      }
    : null;

  const handleAddToCart = async () => {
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
    setOrderSuccessId(null);
    setIsShippingOpen(true);
  };

  const handleShippingSubmit = async (addressData: AddressData) => {
    setIsSubmitting(true);
    const emailToSave = addressData.email || user?.email || 'guest@aadityaaura.com';
    const baseTotal = activePrice * qty;
    const codFee = addressData.paymentMethod === 'cod' ? (isFrag ? 50 : 0) : 0;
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
          <div className="relative rounded-[14px] overflow-hidden bg-[#f8f6f2] border border-[#e9e4dc] aspect-[4/5] sm:aspect-square max-h-[560px] w-full group">
            {images[activeImage] ? (
              <div className="absolute inset-0 p-2">
                <DriveImage
                  src={images[activeImage]}
                  alt={product.title}
                  className="w-full h-full object-contain object-center"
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
                  className={`w-[84px] h-[84px] rounded-[12px] overflow-hidden shrink-0 cursor-pointer border-0 p-0 ${
                    activeImage === idx ? 'ring-[3px] ring-[#0a0a0a]' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <DriveImage src={img} alt="" className="w-full h-full object-contain bg-[#f8f6f2]" />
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

          {(product.promoCode === 'AURA' || product.id === 'FzuHzrqhOZOWaMs72hgY') && (
            <div className="mb-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-300 text-amber-900 text-[12px] font-bold px-3.5 py-2 rounded-xl">
              <span>🔥 Use code <strong className="underline">AURA</strong> at checkout to get 23% extra OFF (₹999 only — First 51 orders!)</span>
            </div>
          )}

          <div className="text-[#6b6b6b] text-[14px]">{categoryName}</div>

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
                shareProductDirectly(product);
                showToast('Share link ready');
              }}
              className="bg-white border border-[#e6e6e6] hover:border-[#0a0a0a] text-[#0a0a0a] px-5 py-3 rounded-[40px] font-bold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>

          <p className="text-[#6b6b6b] text-[13px] mt-4">
            Free shipping over ₹999 · Hallmarked purity &amp; secure Razorpay / COD checkout
          </p>
        </div>
      </div>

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
        codPrice={activePrice * qty + (isFrag ? 50 : 0)}
        selectedVariant={selectedVariantObj}
        isFragrance={isFrag}
      />
    </div>
  );
}
