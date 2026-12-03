import { CheckCircle2, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import type { CartItem, MenuItem, OrderRecord } from '../types';
import { DELIVERY_ZONES } from './HeroSection';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  upsellItems: MenuItem[];
  fulfillmentType: 'Delivery' | 'Self-Pickup';
  deliveryZone: string;
  onFulfillmentChange: (type: 'Delivery' | 'Self-Pickup') => void;
  onZoneChange: (zone: string) => void;
  onQuickAddUpsell: (item: MenuItem) => void;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearBag: () => void;
  onOrderConfirmed: (order: OrderRecord) => void;
  onTrackCode: (code: string) => void;
}

const FREE_DELIVERY_THRESHOLD = 1500;
const STANDARD_DELIVERY_FEE = 150;

export function CartDrawer({
  open,
  items,
  upsellItems,
  fulfillmentType,
  deliveryZone,
  onFulfillmentChange,
  onZoneChange,
  onQuickAddUpsell,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
  onOrderConfirmed,
  onTrackCode,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'Online Transfer' | 'WhatsApp Confirm'>('COD');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!open) {
      setCheckoutError(null);
    }
  }, [open]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = appliedPromo
    ? Math.round((subtotal * appliedPromo.discountPercent) / 100)
    : 0;
  const deliveryFee =
    items.length === 0 || fulfillmentType === 'Self-Pickup'
      ? 0
      : subtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : STANDARD_DELIVERY_FEE;
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryFee);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const visibleUpsells = upsellItems
    .filter((u) => !items.some((i) => i.menuItemId === u.id))
    .slice(0, 3);

  const handleApplyPromo = async () => {
    setPromoFeedback(null);
    if (!promoInput.trim()) return;
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedPromo(null);
        setPromoFeedback(data.error || 'Invalid promo code.');
        return;
      }
      setAppliedPromo({ code: data.code, discountPercent: data.discountPercent });
      setPromoFeedback(`Applied ${data.code} (${data.discountPercent}% off)`);
    } catch {
      setPromoFeedback('Could not validate promo code.');
    }
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryAddress,
          deliveryZone,
          fulfillmentType,
          paymentMethod,
          notes,
          promoCode: appliedPromo?.code || null,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            selectedSize: i.selectedSize,
            spiceChoice: i.spiceChoice,
            extraCheese: i.extraCheese,
            mealUpgrade: Boolean(i.mealUpgrade),
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Could not place order.');
        return;
      }

      setConfirmedOrder(data.order);
      onOrderConfirmed(data.order);
      onClearBag();
      setAppliedPromo(null);
      setPromoInput('');
      setPromoFeedback(null);
    } catch {
      setCheckoutError('Network error while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummaryUrl = confirmedOrder
    ? `https://wa.me/923005550192?text=${encodeURIComponent(
        `Hi EmberCrust Kitchen! ${confirmedOrder.fulfillmentType} Order ${confirmedOrder.orderCode} for ${confirmedOrder.customerName} (${confirmedOrder.deliveryZone}). Total: Rs. ${confirmedOrder.total.toLocaleString()} (${confirmedOrder.paymentMethod}).`
      )}`
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order bag and checkout"
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#161413]">
              {confirmedOrder ? 'Order Confirmed' : 'Your Order Bag'}
            </h2>
            {!confirmedOrder && (
              <p className="text-xs text-[#57534E]">
                {fulfillmentType === 'Self-Pickup'
                  ? 'Self-Pickup ready in ~15 mins (Zero delivery fee)'
                  : remainingForFree > 0
                    ? `Add Rs. ${remainingForFree.toLocaleString()} more for free delivery`
                    : 'You unlocked Free Hot Delivery'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close order bag"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E7E5E0] text-[#161413] hover:bg-[#FAF8F5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
                  <div>
                    <p className="font-display text-lg font-bold text-[#14532D]">
                      Order {confirmedOrder.orderCode} Confirmed
                    </p>
                    <p className="mt-1 text-sm text-[#166534]">
                      Our kitchen has received your {confirmedOrder.fulfillmentType.toLowerCase()} ticket and started prepping fresh dough.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF8F5] p-5 text-sm">
                <div className="flex justify-between border-b border-[#E7E5E0] pb-3">
                  <span className="text-[#57534E]">{confirmedOrder.fulfillmentType}</span>
                  <span className="font-semibold text-[#161413]">
                    {confirmedOrder.customerName}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {confirmedOrder.items.map((line, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-[#161413]">
                        {line.quantity}× {line.name} ({line.selectedSize}
                        {line.mealUpgrade ? ' + Meal' : ''})
                      </span>
                      <span className="font-mono tabular-nums">
                        Rs. {(line.unitPrice * line.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-[#E7E5E0] pt-3 font-semibold text-[#161413]">
                  <span>Total ({confirmedOrder.paymentMethod})</span>
                  <span className="font-mono tabular-nums">
                    Rs. {confirmedOrder.total.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const code = confirmedOrder.orderCode;
                    setConfirmedOrder(null);
                    onClose();
                    onTrackCode(code);
                  }}
                  className="min-h-[44px] w-full cursor-pointer rounded-lg bg-[#D61F26] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B3191F]"
                >
                  Track Live Kitchen Status ({confirmedOrder.orderCode})
                </button>
                <a
                  href={whatsappSummaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#E7E5E0] bg-white px-5 py-3 text-sm font-semibold text-[#161413] hover:border-[#161413]"
                >
                  <MessageCircle className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  <span>Send Copy on WhatsApp</span>
                </a>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <p className="font-display text-xl font-bold text-[#161413]">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#57534E]">
                Add a crispy chicken bucket, wood-fired pizza, pasta bowl, shake, or cake to begin.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[42px] cursor-pointer rounded-lg bg-[#161413] px-5 py-2 text-sm font-semibold text-white"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Line items */}
              <ul className="divide-y divide-[#E7E5E0]">
                {items.map((item) => (
                  <li key={item.cartKey} className="flex items-start justify-between gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base font-semibold text-[#161413]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#57534E]">
                        {item.selectedSize} · {item.spiceChoice}
                        {item.mealUpgrade ? ' · Meal (Fries & Drink)' : ''}
                        {item.extraCheese ? ' · Extra Cheese/Dip' : ''}
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#161413] tabular-nums">
                        Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-[#E7E5E0] bg-[#FAF8F5]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-[#161413]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-[#161413]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartKey)}
                        aria-label={`Remove ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#78716C] hover:bg-[#FEF2F2] hover:text-[#D61F26]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* KFC / Foodpanda style Complete Your Meal Upsells */}
              {visibleUpsells.length > 0 && (
                <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF8F5] p-4">
                  <p className="text-xs font-semibold text-[#161413]">
                    Complete Your Meal
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2">
                    {visibleUpsells.map((up) => (
                      <div
                        key={up.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#E7E5E0] bg-white p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {up.imageUrl && (
                            <img
                              src={up.imageUrl}
                              alt={up.name}
                              referrerPolicy="no-referrer"
                              className="h-10 w-12 shrink-0 rounded object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#161413]">
                              {up.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#57534E] tabular-nums">
                              Rs. {up.basePrice.toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAddUpsell(up)}
                          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#161413] px-2.5 text-xs font-semibold text-white hover:bg-[#D61F26]"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Add</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Promo Code */}
              <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF8F5] p-4">
                <label className="block text-xs font-semibold text-[#161413]">
                  Promo Code (Try EMBER15 or CRUNCH10)
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="EMBER15"
                    className="h-10 flex-1 rounded-lg border border-[#E7E5E0] bg-white px-3 font-mono text-sm uppercase text-[#161413] focus:border-[#D61F26] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="min-h-[40px] cursor-pointer rounded-lg bg-[#161413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className="mt-2 text-xs font-medium text-[#57534E]">{promoFeedback}</p>
                )}
              </div>

              {/* Totals */}
              <div className="space-y-2 border-t border-[#E7E5E0] pt-4 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">Rs. {subtotal.toLocaleString()}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Promo Discount ({appliedPromo?.code})</span>
                    <span className="font-mono tabular-nums">
                      -Rs. {discountAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>
                    {fulfillmentType === 'Self-Pickup' ? 'Self-Pickup Fee' : 'Delivery Fee'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {deliveryFee === 0 ? 'Free' : `Rs. ${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E7E5E0] pt-2 text-base font-bold text-[#161413]">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">Rs. {grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handlePlaceOrder} className="space-y-3 border-t border-[#E7E5E0] pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#161413]">
                    {fulfillmentType === 'Self-Pickup' ? 'Pickup Details' : 'Delivery Details'}
                  </h3>
                  <div className="inline-flex rounded-lg border border-[#E7E5E0] bg-[#FAF8F5] p-0.5 text-xs">
                    {(['Delivery', 'Self-Pickup'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onFulfillmentChange(m)}
                        className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold ${
                          fulfillmentType === m ? 'bg-white text-[#161413] shadow-xs' : 'text-[#57534E]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="h-11 rounded-lg border border-[#E7E5E0] bg-white px-3 text-sm text-[#161413] focus:border-[#D61F26] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone (e.g. 0300-5550192)"
                    className="h-11 rounded-lg border border-[#E7E5E0] bg-white px-3 text-sm text-[#161413] focus:border-[#D61F26] focus:outline-none"
                  />
                </div>

                {fulfillmentType === 'Delivery' ? (
                  <>
                    <select
                      value={deliveryZone}
                      onChange={(e) => onZoneChange(e.target.value)}
                      aria-label="Delivery Zone"
                      className="h-11 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 text-sm text-[#161413] focus:border-[#D61F26] focus:outline-none"
                    >
                      {DELIVERY_ZONES.map((zone) => (
                        <option key={zone} value={zone}>
                          {zone}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House / Street / Landmark"
                      className="h-11 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 text-sm text-[#161413] focus:border-[#D61F26] focus:outline-none"
                    />
                  </>
                ) : (
                  <p className="rounded-lg border border-[#E7E5E0] bg-[#FAF8F5] px-3 py-2.5 text-xs text-[#57534E]">
                    Pickup Counter: 14 Civic Center Boulevard, Phase 7 (Ready in ~15 mins)
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {(['COD', 'Online Transfer', 'WhatsApp Confirm'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`min-h-[40px] cursor-pointer rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                        paymentMethod === method
                          ? 'border-[#161413] bg-[#161413] text-white'
                          : 'border-[#E7E5E0] bg-white text-[#57534E]'
                      }`}
                    >
                      {method === 'COD'
                        ? fulfillmentType === 'Self-Pickup'
                          ? 'Pay at Counter'
                          : 'Cash on Delivery'
                        : method}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Kitchen notes (optional — e.g. extra dip, ring bell)"
                  className="h-11 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 text-sm text-[#161413] focus:border-[#D61F26] focus:outline-none"
                />

                {checkoutError && (
                  <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] w-full cursor-pointer rounded-lg bg-[#D61F26] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3191F] disabled:opacity-60"
                >
                  {submitting
                    ? 'Sending to Kitchen...'
                    : `Place Order · Rs. ${grandTotal.toLocaleString()}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
