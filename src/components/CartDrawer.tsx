import { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import DriveImage from './DriveImage';
import type { AddressData } from './ShippingModal';
import { checkoutWithRazorpay } from '../utils/razorpay';
import { db } from '../firebase/config';
import { addDoc, collection, doc, updateDoc, increment } from 'firebase/firestore';

const ShippingModal = lazy(() => import('./ShippingModal'));

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, clearCart, cartTotal, showToast } = useCart();
  const { user } = useAuth();
  const [isShippingOpen, setIsShippingOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccessId, setOrderSuccessId] = useState<string | null>(null);

  const handleCheckoutClick = () => {
    if (!items.length) {
      showToast('Your cart is empty');
      return;
    }
    setOrderSuccessId(null);
    setIsShippingOpen(true);
  };

  const handleShippingSubmit = async (addressData: AddressData) => {
    if (!items.length) return;
    setIsSubmitting(true);

    const emailToSave = addressData.email || user?.email || 'guest@aadityaaura.com';
    const codFee = addressData.paymentMethod === 'cod' ? 50 : 0;
    const finalTotal = addressData.finalAmount ?? (cartTotal + codFee);
    const summaryTitle =
      items.length === 1
        ? items[0].title
        : `${items[0].title} + ${items.length - 1} more item(s)`;

    const orderItems = items.map((i) => ({
      productId: i.productId,
      productTitle: i.title,
      price: i.price,
      imageUrl: i.imageUrl,
      quantity: i.qty,
      type: i.type || null,
      size: i.size || null,
    }));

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
          promoCode: addressData.promoCode || null,
          promoDiscount: addressData.promoDiscount || 0,
          items: orderItems,
          totalAmount: finalTotal,
          status: 'Pending (Cash on Delivery)',
          createdAt: new Date().toISOString(),
        });
        setOrderSuccessId(orderRef.id);
        if (addressData.promoCode === 'AURA') {
          updateDoc(doc(db, 'products', 'FzuHzrqhOZOWaMs72hgY'), { auraRedeemCount: increment(1) }).catch(() => {});
        }
        await clearCart();
        showToast('Order placed successfully!');
      } catch (err) {
        console.error('Error saving COD order:', err);
        showToast('Failed to place order. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    checkoutWithRazorpay({
      amount: finalTotal,
      description: `Order for ${summaryTitle}`,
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
            promoCode: addressData.promoCode || null,
            promoDiscount: addressData.promoDiscount || 0,
            items: orderItems,
            totalAmount: finalTotal,
            status: 'Paid / Processing',
            createdAt: new Date().toISOString(),
          });
          setOrderSuccessId(orderRef.id);
          await clearCart();
          showToast('Payment successful! Order confirmed.');
        } catch (err) {
          console.error('Error saving paid order:', err);
          showToast('Payment succeeded, but order sync had an issue.');
        } finally {
          setIsSubmitting(false);
        }
      },
      onDismiss: () => {
        setIsSubmitting(false);
      },
    });
  };

  return (
    <>
      {/* Overlay */}
      <div
        onClick={closeCart}
        className={`fixed inset-0 bg-black/45 z-[150] transition-opacity duration-300 ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      />

      {/* Slide-out Cart Drawer */}
      <aside
        aria-label="Cart"
        className={`fixed top-0 right-0 h-full w-[390px] max-w-[92vw] bg-white z-[200] flex flex-col shadow-[-12px_0_50px_rgba(0,0,0,0.25)] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#e6e6e6]">
          <h3 className="text-[18px] font-bold tracking-tight text-[#0a0a0a]">Your Cart</h3>
          <button
            onClick={closeCart}
            aria-label="Close"
            className="bg-transparent border-0 text-[26px] leading-none cursor-pointer text-[#0a0a0a] hover:text-[#ff6900] transition-colors"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {!items.length ? (
            <div className="text-center text-[#6b6b6b] py-16 px-4 leading-relaxed">
              Your cart is empty.
              <br />
              <br />
              <Link
                to="/collections"
                onClick={closeCart}
                className="text-[#ff6900] font-bold hover:underline"
              >
                Start shopping →
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 py-4 border-b border-[#e6e6e6]"
              >
                <Link
                  to={`/product/${item.productId}`}
                  onClick={closeCart}
                  className="w-[78px] h-[96px] rounded-[10px] overflow-hidden bg-[#f5f5f5] shrink-0 block"
                >
                  <DriveImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.productId}`}
                    onClick={closeCart}
                    className="text-[14px] font-bold text-[#0a0a0a] hover:text-[#ff6900] line-clamp-2"
                  >
                    {item.title}
                  </Link>
                  {(item.type || item.size) && (
                    <div className="text-[12px] text-[#6b6b6b] mt-1">
                      {[item.type, item.size].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <div className="inline-flex items-center border border-[#e6e6e6] rounded-[6px] mt-2 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, -1)}
                      className="w-[30px] h-[30px] bg-white hover:bg-[#f5f5f5] text-[16px] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-[34px] text-center text-[13px] font-bold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, 1)}
                      className="w-[30px] h-[30px] bg-white hover:bg-[#f5f5f5] text-[16px] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="block bg-transparent border-0 text-[#6b6b6b] hover:text-[#0a0a0a] text-[12px] underline mt-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                <div className="font-extrabold text-[14px] whitespace-nowrap text-[#0a0a0a]">
                  ₹{(item.price * item.qty).toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-4 border-t border-[#e6e6e6] bg-white">
          <div className="flex justify-between font-extrabold text-[17px] mb-3.5 text-[#0a0a0a]">
            <span>Subtotal</span>
            <span>₹{cartTotal.toLocaleString('en-IN')}</span>
          </div>
          <button
            type="button"
            onClick={handleCheckoutClick}
            className="w-full bg-[#ff6900] hover:opacity-90 text-white border-0 py-4 rounded-[40px] font-bold uppercase tracking-wider text-[14px] cursor-pointer transition-opacity"
          >
            Checkout
          </button>
        </div>
      </aside>

      {isShippingOpen && (
        <Suspense fallback={null}>
          <ShippingModal
            isOpen={isShippingOpen}
            onClose={() => {
              setIsShippingOpen(false);
              if (orderSuccessId) {
                setOrderSuccessId(null);
                closeCart();
              }
            }}
            onSubmit={handleShippingSubmit}
            isSubmitting={isSubmitting}
            orderSuccessId={orderSuccessId}
            defaultEmail={user?.email || ''}
            defaultName={user?.displayName || ''}
            codAvailable={true}
            price={cartTotal}
            codPrice={cartTotal + 50}
          />
        </Suspense>
      )}
    </>
  );
}
