import { Check, Clock, Flame, PackageCheck, RefreshCw, Search, Truck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { OrderRecord, OrderStatus } from '../types';

interface TrackOrderViewProps {
  initialCode?: string;
}

const PROGRESS_STEPS: Array<{ status: OrderStatus; label: string; detail: string }> = [
  { status: 'Confirmed', label: 'Order Confirmed', detail: 'Ticket received by kitchen' },
  { status: 'Preparing', label: 'Prepping Fresh', detail: 'Hand-stretching dough & seasoning' },
  { status: 'In the Oven', label: 'Stone-Baked / Fried', detail: 'Cooking at peak heat' },
  { status: 'Out for Delivery', label: 'Rider Dispatched', detail: 'Packed in thermal bag en route' },
  { status: 'Delivered', label: 'Delivered Hot', detail: 'Handed over at doorstep' },
];

export function TrackOrderView({ initialCode = 'EC-1042' }: TrackOrderViewProps) {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = useCallback(async (codeToFetch: string) => {
    const clean = codeToFetch.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Could not fetch live order status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCodeInput(initialCode);
    void fetchOrder(initialCode);
  }, [initialCode, fetchOrder]);

  useEffect(() => {
    if (!order || order.status === 'Delivered' || order.status === 'Cancelled') return;
    const timer = window.setInterval(() => {
      void fetchOrder(order.orderCode);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [order, fetchOrder]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchOrder(codeInput);
  };

  const activeIdx = order
    ? PROGRESS_STEPS.findIndex((s) => s.status === order.status)
    : -1;

  return (
    <section className="mx-auto max-w-[1000px] px-4 py-12 sm:px-8">
      <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6 sm:p-10">
        <div className="flex flex-col gap-4 border-b border-[#E7E5E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#C81E1E]">
              Real-Time Kitchen Telemetry
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#141312]">
              Track Your Order
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
            <span>Try sample tickets:</span>
            {['EC-1041', 'EC-1042', 'EC-1043'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setCodeInput(sample);
                  void fetchOrder(sample);
                }}
                className="cursor-pointer rounded-md border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 py-1 font-mono font-medium text-[#141312] hover:border-[#141312]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Enter Order Code (e.g. EC-1042)"
              aria-label="Order Code"
              className="h-12 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] pr-4 pl-10 font-mono text-sm uppercase text-[#141312] focus:border-[#C81E1E] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] cursor-pointer rounded-lg bg-[#C81E1E] px-6 text-sm font-semibold text-white hover:bg-[#A61818] disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-8 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-5">
              <div>
                <p className="text-xs text-[#57534E]">
                  Order <span className="font-mono font-semibold text-[#141312]">{order.orderCode}</span> ·{' '}
                  <span>{order.customerName}</span> · <span>{order.deliveryZone}</span>
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#141312]">
                  Status: {order.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchOrder(order.orderCode)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#141312] hover:border-[#141312]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            {order.status === 'Cancelled' ? (
              <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]">
                This order was cancelled. Please contact our kitchen desk if you need assistance.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = idx <= activeIdx;
                  const current = idx === activeIdx;
                  const Icon =
                    idx === 0
                      ? Check
                      : idx === 1
                        ? Clock
                        : idx === 2
                          ? Flame
                          : idx === 3
                            ? Truck
                            : PackageCheck;
                  return (
                    <div
                      key={step.status}
                      className={`rounded-xl border p-4 transition-colors ${
                        current
                          ? 'border-[#C81E1E] bg-[#FEF2F2]'
                          : completed
                            ? 'border-[#141312] bg-[#141312] text-white'
                            : 'border-[#E7E5E0] bg-white text-[#78716C]'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          current ? 'text-[#C81E1E]' : completed ? 'text-white' : 'text-[#A8A29E]'
                        }`}
                        aria-hidden="true"
                      />
                      <p
                        className={`mt-3 font-display text-sm font-bold ${
                          current ? 'text-[#C81E1E]' : completed ? 'text-white' : 'text-[#141312]'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          current
                            ? 'text-[#7F1D1D]'
                            : completed
                              ? 'text-white/80'
                              : 'text-[#78716C]'
                        }`}
                      >
                        {step.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Itemized Receipt */}
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#141312]">
                Order Summary
              </h2>
              <ul className="mt-4 divide-y divide-[#F1EFEA] text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex items-center justify-between py-3">
                    <div>
                      <span className="font-semibold text-[#141312]">
                        {item.quantity}× {item.name}
                      </span>
                      <span className="block text-xs text-[#57534E]">
                        {item.selectedSize} · {item.spiceChoice}
                        {item.extraCheese ? ' · Extra Cheese/Dip' : ''}
                      </span>
                    </div>
                    <span className="font-mono font-medium text-[#141312] tabular-nums">
                      Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-1.5 border-t border-[#E7E5E0] pt-4 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    Rs. {order.subtotal.toLocaleString()}
                  </span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Promo ({order.promoCode})</span>
                    <span className="font-mono tabular-nums">
                      -Rs. {order.discountAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>Delivery</span>
                  <span className="font-mono tabular-nums">
                    {order.deliveryFee === 0 ? 'Free' : `Rs. ${order.deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-base font-bold text-[#141312]">
                  <span>Total ({order.paymentMethod})</span>
                  <span className="font-mono tabular-nums">Rs. {order.total.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
