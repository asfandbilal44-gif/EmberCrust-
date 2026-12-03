import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';

export type AppView = 'storefront' | 'track' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  bagCount: number;
  onOpenBag: () => void;
}

export function Navbar({ activeView, onNavigate, bagCount, onOpenBag }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E5E0] bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLink('storefront', 'top');
          }}
          className="font-display text-xl font-extrabold tracking-tight text-[#141312] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C81E1E]"
        >
          EmberCrust
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <button
            type="button"
            onClick={() => handleLink('storefront', 'menu')}
            className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#141312] ${
              activeView === 'storefront' ? 'text-[#141312]' : ''
            }`}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => handleLink('storefront', 'deals')}
            className="cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#141312]"
          >
            Chef Deals
          </button>
          <button
            type="button"
            onClick={() => handleLink('track')}
            className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#141312] ${
              activeView === 'track'
                ? 'text-[#C81E1E] underline decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#141312] ${
              activeView === 'admin'
                ? 'text-[#C81E1E] underline decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Kitchen Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#C81E1E] px-4 py-2 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#A61818] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Order Bag</span>
            <span className="font-mono text-xs tabular-nums">({bagCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E7E5E0] bg-white text-[#141312] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E7E5E0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2 text-sm font-medium text-[#141312]">
            <button
              type="button"
              onClick={() => handleLink('storefront', 'menu')}
              className="flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left hover:bg-[#FAF9F6]"
            >
              <span>Menu</span>
            </button>
            <button
              type="button"
              onClick={() => handleLink('storefront', 'deals')}
              className="flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left hover:bg-[#FAF9F6]"
            >
              <span>Chef Deals</span>
            </button>
            <button
              type="button"
              onClick={() => handleLink('track')}
              className="flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left hover:bg-[#FAF9F6]"
            >
              <span>Track Order</span>
            </button>
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className="flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left hover:bg-[#FAF9F6]"
            >
              <span>Kitchen Admin</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
