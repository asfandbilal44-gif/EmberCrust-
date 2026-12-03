import { ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPortalView } from './components/AdminPortalView';
import { CartDrawer } from './components/CartDrawer';
import { DealsAndReviews } from './components/DealsAndReviews';
import { Footer } from './components/Footer';
import { DELIVERY_ZONES, HeroSection } from './components/HeroSection';
import { ItemModal } from './components/ItemModal';
import { MenuSection, type MenuSortOption } from './components/MenuSection';
import { Navbar, type AppView } from './components/Navbar';
import { TrackOrderView } from './components/TrackOrderView';
import type {
  CartItem,
  CustomerReview,
  MenuCategory,
  MenuItem,
  OrderRecord,
} from './types';

const FAVORITES_KEY = 'embercrust_favorites';
const RECENT_ORDERS_KEY = 'embercrust_recent_orders';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [showBanner, setShowBanner] = useState(true);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<MenuSortOption>('featured');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlySpicy, setOnlySpicy] = useState(false);

  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [recentOrders, setRecentOrders] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [fulfillmentType, setFulfillmentType] = useState<'Delivery' | 'Self-Pickup'>('Delivery');
  const [deliveryZone, setDeliveryZone] = useState(DELIVERY_ZONES[0]);

  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState('EC-1042');

  const fetchMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      if (!res.ok) {
        setMenuError(data.error || 'Could not load menu.');
        return;
      }
      setMenuItems(data.items || []);
    } catch {
      setMenuError('Unable to connect to kitchen menu server.');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await fetch('/api/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
      }
    } catch {
      // ignore non-critical review fetch error
    }
  }, []);

  useEffect(() => {
    void fetchMenu();
    void fetchReviews();
  }, [fetchMenu, fetchReviews]);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  const handleToggleFavorite = (menuItemId: number) => {
    setFavorites((prev) => {
      const next = prev.includes(menuItemId)
        ? prev.filter((id) => id !== menuItemId)
        : [...prev, menuItemId];
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const filteredMenu = useMemo(() => {
    const base = menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (onlyFavorites && !favorites.includes(item.id)) {
        return false;
      }
      if (onlySpicy && item.spiceLevel !== 'Hot') {
        return false;
      }
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.basePrice - a.basePrice);
    }
    if (sortBy === 'fastest') {
      return [...base].sort((a, b) => a.prepMinutes - b.prepMinutes);
    }
    return base;
  }, [menuItems, selectedCategory, onlyFavorites, onlySpicy, favorites, searchQuery, sortBy]);

  const dealItems = useMemo(
    () => menuItems.filter((item) => item.category === 'deals'),
    [menuItems]
  );

  const upsellItems = useMemo(
    () =>
      menuItems.filter(
        (item) =>
          item.slug === 'chilled-craft-cola' ||
          item.slug === 'peri-garlic-crispy-fries' ||
          item.slug === 'warm-molten-chocolate-lava-cake' ||
          item.slug === 'mint-citrus-cooler'
      ),
    [menuItems]
  );

  const bagCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );

  const bagSubtotal = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cartItems]
  );

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const addToBag = (incoming: CartItem) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.cartKey === incoming.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === incoming.cartKey
            ? { ...i, quantity: Math.min(20, i.quantity + incoming.quantity) }
            : i
        );
      }
      return [...prev, incoming];
    });
    setToastMessage(`Added ${incoming.name} (${incoming.selectedSize}) to bag`);
  };

  const handleQuickAdd = (item: MenuItem) => {
    const defaultSize = item.sizes[0] || { label: 'Standard', price: item.basePrice };
    addToBag({
      cartKey: `${item.id}::${defaultSize.label}::${item.spiceLevel}::plain::solo`,
      menuItemId: item.id,
      name: item.name,
      category: item.category,
      selectedSize: defaultSize.label,
      spiceChoice: item.spiceLevel,
      extraCheese: false,
      mealUpgrade: false,
      unitPrice: defaultSize.price,
      quantity: 1,
      imageUrl: item.imageUrl,
    });
  };

  const handleIncrementByDish = (menuItemId: number) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === menuItemId);
      if (idx === -1) return prev;
      return prev.map((item, i) =>
        i === idx ? { ...item, quantity: Math.min(20, item.quantity + 1) } : item
      );
    });
  };

  const handleDecrementByDish = (menuItemId: number) => {
    setCartItems((prev) => {
      let idx = -1;
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (prev[i].menuItemId === menuItemId) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return prev;
      return prev
        .map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0);
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCartItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleOrderConfirmed = (order: OrderRecord) => {
    setTrackingCode(order.orderCode);
    setRecentOrders((prev) => {
      const next = [order.orderCode, ...prev.filter((c) => c !== order.orderCode)].slice(0, 5);
      try {
        window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    setToastMessage(`Order ${order.orderCode} sent to kitchen`);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#161413]">
        {/* Slim dismissible announcement strip */}
        {showBanner && (
          <div className="relative flex h-8 items-center overflow-hidden bg-[#161413] text-xs font-medium text-white">
            <div className="flex w-max animate-marquee-slow items-center gap-10 whitespace-nowrap pr-10">
              <span>Free Hot Delivery on orders Rs. 1,500+</span>
              <span>·</span>
              <span>Use code EMBER15 for 15% off orders over Rs. 1,000</span>
              <span>·</span>
              <span>24 Freshly Made Dishes · Burgers, Buckets, Pasta, Shakes &amp; Cakes</span>
              <span>·</span>
              <span>Free Hot Delivery on orders Rs. 1,500+</span>
              <span>·</span>
              <span>Use code EMBER15 for 15% off orders over Rs. 1,000</span>
              <span>·</span>
              <span>24 Freshly Made Dishes · Burgers, Buckets, Pasta, Shakes &amp; Cakes</span>
            </div>
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              aria-label="Dismiss announcement"
              className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-[#161413]/90 text-white/75 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <Navbar
          activeView={activeView}
          onNavigate={handleNavigate}
          bagCount={bagCount}
          onOpenBag={() => setCartOpen(true)}
        />

        <main className="flex-1 pb-16">
          {activeView === 'storefront' && (
            <>
              <HeroSection
                fulfillmentType={fulfillmentType}
                deliveryZone={deliveryZone}
                recentOrders={recentOrders}
                onFulfillmentChange={setFulfillmentType}
                onZoneChange={setDeliveryZone}
                onExploreMenu={() => handleNavigate('storefront', 'menu')}
                onTrackOrder={(code) => {
                  if (code) setTrackingCode(code);
                  handleNavigate('track');
                }}
              />
              <MenuSection
                items={filteredMenu}
                allItems={menuItems}
                cartItems={cartItems}
                favorites={favorites}
                loading={menuLoading}
                error={menuError}
                selectedCategory={selectedCategory}
                searchQuery={searchQuery}
                sortBy={sortBy}
                onlyFavorites={onlyFavorites}
                onlySpicy={onlySpicy}
                onCategoryChange={setSelectedCategory}
                onSearchChange={setSearchQuery}
                onSortChange={setSortBy}
                onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
                onToggleOnlySpicy={() => setOnlySpicy((v) => !v)}
                onToggleFavorite={handleToggleFavorite}
                onSelectDish={setCustomizingItem}
                onQuickAdd={handleQuickAdd}
                onIncrementItem={handleIncrementByDish}
                onDecrementItem={handleDecrementByDish}
              />
              <DealsAndReviews
                deals={dealItems}
                reviews={reviews}
                onSelectDish={setCustomizingItem}
                onQuickAdd={handleQuickAdd}
                onReviewAdded={(rev) => setReviews((prev) => [rev, ...prev])}
              />
            </>
          )}

          {activeView === 'track' && <TrackOrderView initialCode={trackingCode} />}

          {activeView === 'admin' && (
            <AdminPortalView onMenuUpdated={() => void fetchMenu()} />
          )}
        </main>

        <Footer onNavigate={handleNavigate} />

        <AnimatePresence>
          {customizingItem && (
            <ItemModal
              item={customizingItem}
              onClose={() => setCustomizingItem(null)}
              onAddToBag={addToBag}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {cartOpen && (
            <CartDrawer
              open={cartOpen}
              items={cartItems}
              upsellItems={upsellItems}
              fulfillmentType={fulfillmentType}
              deliveryZone={deliveryZone}
              onFulfillmentChange={setFulfillmentType}
              onZoneChange={setDeliveryZone}
              onQuickAddUpsell={handleQuickAdd}
              onClose={() => setCartOpen(false)}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onClearBag={() => setCartItems([])}
              onOrderConfirmed={handleOrderConfirmed}
              onTrackCode={(code) => {
                setTrackingCode(code);
                handleNavigate('track');
              }}
            />
          )}
        </AnimatePresence>

        {/* Compact Foodpanda/KFC style bottom bag bar when bag has items */}
        {bagCount > 0 && !cartOpen && (
          <div className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-md px-4">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl bg-[#D61F26] px-4 text-sm font-semibold text-white shadow-lg transition-transform hover:bg-[#B3191F] active:scale-[0.99]"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>
                  View Order Bag ({bagCount} {bagCount === 1 ? 'item' : 'items'})
                </span>
              </span>
              <span className="font-mono tabular-nums">
                Rs. {bagSubtotal.toLocaleString()}
              </span>
            </button>
          </div>
        )}

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#161413] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
