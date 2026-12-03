import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { DishVisual } from './DishVisual';

export const DELIVERY_ZONES = [
  'Bahria Town / DHA',
  'Chaklala / Saddar',
  'Satellite Town / Commercial',
  'Chakra / Misrial Road',
  'Islamabad Sectors',
];

interface HeroSectionProps {
  fulfillmentType: 'Delivery' | 'Self-Pickup';
  deliveryZone: string;
  recentOrders: string[];
  onFulfillmentChange: (type: 'Delivery' | 'Self-Pickup') => void;
  onZoneChange: (zone: string) => void;
  onExploreMenu: () => void;
  onTrackOrder: (code?: string) => void;
}

export function HeroSection({
  fulfillmentType,
  deliveryZone,
  recentOrders,
  onFulfillmentChange,
  onZoneChange,
  onExploreMenu,
  onTrackOrder,
}: HeroSectionProps) {
  return (
    <section id="top" className="mx-auto max-w-[1280px] px-4 pt-8 pb-10 sm:px-8 sm:pt-10 sm:pb-12">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left copy + Foodpanda/KFC Fulfillment Selector */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between rounded-2xl border border-[#E7E5E0] bg-white p-6 sm:p-9 lg:col-span-6"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#57534E]">
              <span>Rawalpindi &amp; Islamabad</span>
              <span aria-hidden="true">·</span>
              <span>100% Zabiha Halal</span>
              <span aria-hidden="true">·</span>
              <span>Open 12:00 PM – 2:00 AM</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#161413] [text-wrap:balance] sm:text-5xl">
              Wood-fired crusts and crispy crunch, delivered hot.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#57534E]">
              48-hour cold-fermented pizzas, double-crunch buttermilk chicken buckets, Nashville hot burgers, creamy pasta, thick shakes, and warm cakes made fresh to order.
            </p>

            {/* Foodpanda / KFC style Delivery vs Pickup Bar */}
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF8F5] p-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#EAE7E0] p-1">
                {(['Delivery', 'Self-Pickup'] as const).map((mode) => {
                  const active = fulfillmentType === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onFulfillmentChange(mode)}
                      className={`min-h-[38px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#161413] shadow-xs'
                          : 'text-[#57534E] hover:text-[#161413]'
                      }`}
                    >
                      {mode === 'Delivery' ? 'Delivery · 28 min' : 'Self-Pickup · 15 min'}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#D61F26]" aria-hidden="true" />
                {fulfillmentType === 'Delivery' ? (
                  <select
                    value={deliveryZone}
                    onChange={(e) => onZoneChange(e.target.value)}
                    aria-label="Select delivery area"
                    className="h-9 w-full rounded-lg border border-[#E7E5E0] bg-white px-2.5 text-xs font-medium text-[#161413] focus:border-[#D61F26] focus:outline-none"
                  >
                    {DELIVERY_ZONES.map((z) => (
                      <option key={z} value={z}>
                        Delivering to: {z}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs font-medium text-[#161413]">
                    Counter Pickup: 14 Civic Center Boulevard, Phase 7 (No delivery fee)
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#D61F26] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#B3191F] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D61F26]"
              >
                <span>Order Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onTrackOrder()}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-[#E7E5E0] bg-[#FAF8F5] px-5 py-3 text-sm font-semibold text-[#161413] transition-colors duration-150 hover:border-[#161413] whitespace-nowrap shrink-0"
              >
                Track Live Order
              </button>
            </div>

            {recentOrders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#57534E]">
                <Clock className="h-3.5 w-3.5 text-[#D61F26]" aria-hidden="true" />
                <span>Your recent tickets:</span>
                {recentOrders.slice(0, 3).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onTrackOrder(code)}
                    className="cursor-pointer rounded border border-[#E7E5E0] bg-[#FAF8F5] px-2 py-0.5 font-mono font-semibold text-[#161413] hover:border-[#D61F26] hover:text-[#D61F26]"
                  >
                    {code}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E7E5E0] pt-4 text-sm text-[#57534E]">
            <div>
              <span className="font-semibold text-[#161413] tabular-nums">4.9 / 5</span>{' '}
              <span>Customer Rating</span>
            </div>
            <span aria-hidden="true" className="text-[#D6D3CD]">|</span>
            <div>
              <span>Code </span>
              <span className="font-mono font-semibold text-[#D61F26]">EMBER15</span>
              <span> for 15% off Rs. 1,000+</span>
            </div>
          </div>
        </motion.div>

        {/* Right full-bleed 16:9 studio showcase */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-2xl border border-[#E7E5E0] bg-[#161413] lg:col-span-6"
        >
          <DishVisual
            imageUrl="/src/assets/images/hero_ember_feast_1796291263709.jpg"
            alt="EmberCrust wood-fired chicken pizza alongside a crispy fried chicken brioche burger and seasoned fries"
            title="Wood-Fired & Crunch Feast"
            category="deals"
            className="h-full min-h-[300px] w-full lg:h-full"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-6">
            <p className="text-xs font-medium tracking-wide text-white/80">
              Stone Deck Oven · Hand-Breaded Daily
            </p>
            <p className="mt-1 font-display text-xl font-bold text-white">
              Baked at 450°C · Crisp Crunch Packed in Vented Boxes
            </p>
          </div>
        </motion.div>
      </div>

      {/* Full-width 4-column delivery & quality KPI strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E5E0] bg-white px-5 py-4">
          <div className="font-mono text-2xl font-semibold text-[#161413] tabular-nums">
            28 min
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Average dispatch to door</div>
        </div>
        <div className="rounded-xl border border-[#E7E5E0] bg-white px-5 py-4">
          <div className="font-mono text-2xl font-semibold text-[#161413] tabular-nums">
            48 hr
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Cold-fermented artisan dough</div>
        </div>
        <div className="rounded-xl border border-[#E7E5E0] bg-white px-5 py-4">
          <div className="font-mono text-2xl font-semibold text-[#161413] tabular-nums">
            Rs. 1,500
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Free hot delivery threshold</div>
        </div>
        <div className="rounded-xl border border-[#E7E5E0] bg-white px-5 py-4">
          <div className="font-mono text-2xl font-semibold text-[#161413] tabular-nums">
            24 Dishes
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Burgers, buckets, pasta, shakes &amp; cakes</div>
        </div>
      </div>
    </section>
  );
}
