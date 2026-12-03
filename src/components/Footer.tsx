import type { AppView } from './Navbar';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E7E5E0] bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <p className="font-display text-xl font-extrabold text-[#141312]">
              EmberCrust Kitchen
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-[#57534E]">
              Original wood-fired pizza, crispy buttermilk chicken burgers, and charcoal saj wraps crafted daily with 100% Zabiha Halal ingredients.
            </p>
          </div>

          <div className="space-y-2 text-sm md:col-span-3">
            <p className="font-display font-bold text-[#141312]">Explore</p>
            <ul className="space-y-1.5 text-[#57534E]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('storefront', 'menu')}
                  className="cursor-pointer hover:text-[#141312]"
                >
                  Full Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('storefront', 'deals')}
                  className="cursor-pointer hover:text-[#141312]"
                >
                  Chef Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="cursor-pointer hover:text-[#141312]"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="cursor-pointer hover:text-[#141312]"
                >
                  Kitchen Admin
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm text-[#57534E] md:col-span-4">
            <p className="font-display font-bold text-[#141312]">Kitchen Dispatch</p>
            <p>14 Civic Center Boulevard, Phase 7, Rawalpindi &amp; Islamabad Delivery</p>
            <p>Open Daily: 12:00 PM – 2:00 AM</p>
            <p className="font-mono text-[#141312]">Order Desk: 0300-5550192</p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#F1EFEA] pt-6 text-xs text-[#78716C] sm:flex-row sm:items-center">
          <p>© 2026 EmberCrust Kitchen. Original brand, recipes, and storefront.</p>
          <p>Free delivery on orders Rs. 1,500 and above</p>
        </div>
      </div>
    </footer>
  );
}
