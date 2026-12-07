import React, { useEffect, useState } from 'react';
import { Minus, Plus, QrCode, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import type { DiningMode, OrderItemPayload, PaymentMethod } from '../types/luxora.ts';

interface CalculatedSummary {
  items: OrderItemPayload[];
  subtotalLkr: number;
  discountLkr: number;
  appliedCode?: string;
  serviceChargeLkr: number;
  taxLkr: number;
  totalLkr: number;
}

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    language,
    currency,
    diningMode,
    setDiningMode,
    tableNumber,
    setTableNumber,
    menuItems,
    user,
    signInWithGoogle,
    submitOrder,
    navigateTo,
    showToast,
  } = useLuxora();

  const t = TRANSLATIONS[language];

  const [guestName, setGuestName] = useState(user?.displayName || '');
  const [roomNumber, setRoomNumber] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('room_charge');

  const [summary, setSummary] = useState<CalculatedSummary | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.displayName && !guestName) {
      setGuestName(user.displayName);
    }
  }, [user, guestName]);

  // Server-side authoritative pricing calculation
  useEffect(() => {
    if (cart.length === 0) {
      setSummary(null);
      setPromoError(null);
      return;
    }

    let cancelled = false;
    async function recalculate(codeToApply?: string) {
      try {
        const res = await fetch('/api/orders/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((c) => ({
              dishId: c.dish.id,
              quantity: c.quantity,
              customization: c.customization,
              notes: c.notes,
            })),
            discountCode: codeToApply || undefined,
            customCatalog: menuItems.map((m) => ({
              id: m.id,
              name: m.name,
              priceLkr: m.priceLkr,
              available: m.available,
            })),
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          if (codeToApply) {
            setPromoError(data.error || 'Promo code could not be applied.');
            recalculate(undefined);
          }
          return;
        }
        setPromoError(null);
        setSummary(data as CalculatedSummary);
      } catch (err) {
        console.warn('Pricing calculation error:', err);
      }
    }

    recalculate(promoCode.trim() || undefined);
    return () => {
      cancelled = true;
    };
  }, [cart, menuItems, promoCode]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!summary || summary.items.length === 0) return;

    if ((diningMode === 'dine_in' || diningMode === 'table_ordering') && !tableNumber.trim()) {
      showToast('Please enter your dining table number.');
      return;
    }
    if (diningMode === 'room_service' && !roomNumber.trim()) {
      showToast('Please enter your suite or room number.');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = await submitOrder({
        guestName: guestName.trim() || user.displayName || 'LUXORA Guest',
        diningMode,
        ...(tableNumber.trim() ? { tableNumber: tableNumber.trim() } : {}),
        ...(roomNumber.trim() ? { roomNumber: roomNumber.trim() } : {}),
        ...(deliveryInstructions.trim() ? { deliveryInstructions: deliveryInstructions.trim() } : {}),
        ...(specialInstructions.trim() ? { specialInstructions: specialInstructions.trim() } : {}),
        items: summary.items,
        subtotalLkr: summary.subtotalLkr,
        serviceChargeLkr: summary.serviceChargeLkr,
        taxLkr: summary.taxLkr,
        discountLkr: summary.discountLkr,
        totalLkr: summary.totalLkr,
        ...(summary.appliedCode ? { discountCode: summary.appliedCode } : {}),
        paymentMethod,
      });

      setCartOpen(false);
      navigateTo('orders');
      showToast(`Order ${orderId.slice(0, 10)} received by the kitchen.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end"
          onClick={() => setCartOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Order Bag and Checkout"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-[#F8F5EF] dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] border-l border-black/10 dark:border-white/10 flex flex-col"
          >
            <div className="px-6 py-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">{t.cartHeading}</h2>
                <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                  {cart.reduce((s, c) => s + c.quantity, 0)} item(s) · Server-verified totals
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close order drawer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <ShoppingBag className="w-10 h-10 text-[#9A7B3E] dark:text-[#D6B779] mb-3 opacity-80" />
                <p className="font-display text-2xl font-semibold mb-2">{t.emptyCart}</p>
                <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-6">
                  Explore our international dining, short eats, or bespoke beverages to begin your order.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigateTo('menu');
                  }}
                  className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                  {/* Line Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={`${item.dish.id}-${item.customization || ''}`}
                        className="p-3.5 rounded-xl bg-white dark:bg-[#101010] border border-black/8 dark:border-white/8 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{item.dish.name}</p>
                          <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                            {formatPrice(item.dish.priceLkr, currency, language)} each
                          </p>
                          {item.customization && (
                            <p className="text-xs text-[#9A7B3E] dark:text-[#D6B779] mt-0.5">{item.customization}</p>
                          )}
                          {item.notes && (
                            <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-0.5 italic">&ldquo;{item.notes}&rdquo;</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center border border-black/12 dark:border-white/12 rounded-lg">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.dish.id, item.quantity - 1)}
                              aria-label="Decrease item quantity"
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-num w-6 text-center text-xs">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.dish.id, item.quantity + 1)}
                              aria-label="Increase item quantity"
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.dish.id)}
                            aria-label="Remove item"
                            className="p-2 text-[#6B655C] hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Dining Mode Selector */}
                  <div className="pt-4 border-t border-black/10 dark:border-white/10 space-y-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                      Service Mode
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'dine_in', label: 'Dine-In' },
                          { id: 'table_ordering', label: 'QR Table Order' },
                          { id: 'room_service', label: 'Room Service' },
                          { id: 'takeaway', label: 'Takeaway' },
                        ] as Array<{ id: DiningMode; label: string }>
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setDiningMode(m.id)}
                          className={`py-2 px-3 text-xs font-medium rounded-lg border text-left transition-colors ${
                            diningMode === m.id
                              ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/12 dark:bg-[#D6B779]/15'
                              : 'border-black/12 dark:border-white/12'
                          }`}
                        >
                          {m.id === 'table_ordering' && <QrCode className="w-3.5 h-3.5 inline mr-1.5" />}
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Guest Name *</label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={100}
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Full name"
                          className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                        />
                      </div>

                      {(diningMode === 'dine_in' || diningMode === 'table_ordering') && (
                        <div>
                          <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Table Number *</label>
                          <input
                            type="text"
                            required
                            maxLength={20}
                            value={tableNumber}
                            onChange={(e) => setTableNumber(e.target.value)}
                            placeholder="e.g. T-14"
                            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12 font-mono-num"
                          />
                        </div>
                      )}

                      {diningMode === 'room_service' && (
                        <div>
                          <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Suite / Room # *</label>
                          <input
                            type="text"
                            required
                            maxLength={20}
                            value={roomNumber}
                            onChange={(e) => setRoomNumber(e.target.value)}
                            placeholder="e.g. Suite 1402"
                            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12 font-mono-num"
                          />
                        </div>
                      )}
                    </div>

                    {diningMode === 'room_service' && (
                      <div>
                        <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">
                          Suite Delivery Instructions
                        </label>
                        <input
                          type="text"
                          maxLength={250}
                          value={deliveryInstructions}
                          onChange={(e) => setDeliveryInstructions(e.target.value)}
                          placeholder="Ring softly, place trolley by terrace..."
                          className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">
                        Kitchen &amp; Dietary Instructions
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        placeholder="Course pacing, nut allergy, extra cutlery..."
                        className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                      />
                    </div>
                  </div>

                  {/* Promo Code & Settlement Preference */}
                  <div className="pt-4 border-t border-black/10 dark:border-white/10 space-y-3">
                    <div>
                      <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">
                        Privilege / Promo Code (Try LUXORA10 or CHEF15)
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Enter privilege code"
                        className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                      />
                      {promoError && <p className="text-xs text-red-500 mt-1">{promoError}</p>}
                    </div>

                    <div>
                      <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">
                        Settlement Method (Settled Upon Service)
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                      >
                        <option value="room_charge">Charge to Hotel Suite Folio</option>
                        <option value="card_at_table">Card Terminal at Table / Delivery</option>
                        <option value="pay_at_counter">Settle at Hospitality Desk</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Sticky Checkout Footer */}
                <div className="p-6 border-t border-black/10 dark:border-white/10 bg-white dark:bg-[#141414] space-y-2 text-xs">
                  {summary && (
                    <>
                      <div className="flex justify-between text-[#6B655C] dark:text-[#969086]">
                        <span>Subtotal</span>
                        <span className="font-mono-num">{formatPrice(summary.subtotalLkr, currency, language)}</span>
                      </div>
                      {summary.discountLkr > 0 && (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>Privilege ({summary.appliedCode})</span>
                          <span className="font-mono-num">-{formatPrice(summary.discountLkr, currency, language)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#6B655C] dark:text-[#969086]">
                        <span>Service Charge (10%)</span>
                        <span className="font-mono-num">{formatPrice(summary.serviceChargeLkr, currency, language)}</span>
                      </div>
                      <div className="flex justify-between text-[#6B655C] dark:text-[#969086]">
                        <span>Government Taxes &amp; VAT (10%)</span>
                        <span className="font-mono-num">{formatPrice(summary.taxLkr, currency, language)}</span>
                      </div>
                      <div className="flex justify-between text-base font-semibold pt-2 border-t border-black/10 dark:border-white/10">
                        <span>Total</span>
                        <span className="font-mono-num text-[#9A7B3E] dark:text-[#D6B779]">
                          {formatPrice(summary.totalLkr, currency, language)}
                        </span>
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !summary}
                    className="mt-3 w-full min-h-[46px] px-6 py-3 text-sm font-medium rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer"
                  >
                    {!user
                      ? 'Sign In with Google to Confirm Order'
                      : submitting
                        ? 'Submitting to Kitchen...'
                        : t.checkoutAction}
                  </button>
                </div>
              </form>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
