import { Flame, Heart, Minus, Plus, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { CartItem, MenuCategory, MenuItem } from '../types';
import { DishVisual } from './DishVisual';

export type MenuSortOption = 'featured' | 'price-asc' | 'price-desc' | 'fastest';

interface MenuSectionProps {
  items: MenuItem[];
  allItems: MenuItem[];
  cartItems: CartItem[];
  favorites: number[];
  loading: boolean;
  error: string | null;
  selectedCategory: MenuCategory | 'all';
  searchQuery: string;
  sortBy: MenuSortOption;
  onlyFavorites: boolean;
  onlySpicy: boolean;
  onCategoryChange: (cat: MenuCategory | 'all') => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: MenuSortOption) => void;
  onToggleOnlyFavorites: () => void;
  onToggleOnlySpicy: () => void;
  onToggleFavorite: (menuItemId: number) => void;
  onSelectDish: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onIncrementItem: (menuItemId: number) => void;
  onDecrementItem: (menuItemId: number) => void;
}

const CATEGORY_CARDS: Array<{
  id: MenuCategory | 'all';
  label: string;
  thumb: string;
}> = [
  {
    id: 'all',
    label: 'All Menu',
    thumb: '/src/assets/images/hero_ember_feast_1796291263709.jpg',
  },
  {
    id: 'burgers',
    label: 'Burgers',
    thumb: '/src/assets/images/burger_nashville_hot_1796293661959.jpg',
  },
  {
    id: 'pizza',
    label: 'Pizza',
    thumb: '/src/assets/images/pizza_fajita_jalapeno_1796293662756.jpg',
  },
  {
    id: 'deals',
    label: 'Buckets & Deals',
    thumb: '/src/assets/images/bucket_kfc_crunch_1796293661899.jpg',
  },
  {
    id: 'pasta',
    label: 'Pasta',
    thumb: '/src/assets/images/pasta_spicy_penne_1796293084682.jpg',
  },
  {
    id: 'sides',
    label: 'Fries & Wings',
    thumb: '/src/assets/images/fries_truffle_parmesan_1796293662431.jpg',
  },
  {
    id: 'wraps',
    label: 'Wraps',
    thumb: '/src/assets/images/wrap_charcoal_shawarma_1796291263498.jpg',
  },
  {
    id: 'shakes',
    label: 'Shakes',
    thumb: '/src/assets/images/shake_belgian_oreo_1796293085674.jpg',
  },
  {
    id: 'icecream',
    label: 'Ice Creams',
    thumb: '/src/assets/images/icecream_pistachio_mango_1796293664406.jpg',
  },
  {
    id: 'cakes',
    label: 'Cakes',
    thumb: '/src/assets/images/cake_biscoff_cheesecake_1796293662748.jpg',
  },
  {
    id: 'drinks',
    label: 'Beverages',
    thumb: '/src/assets/images/drink_mint_cooler_1796292203060.jpg',
  },
];

export function MenuSection({
  items,
  allItems,
  cartItems,
  favorites,
  loading,
  error,
  selectedCategory,
  searchQuery,
  sortBy,
  onlyFavorites,
  onlySpicy,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onToggleOnlyFavorites,
  onToggleOnlySpicy,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
  onIncrementItem,
  onDecrementItem,
}: MenuSectionProps) {
  const getCategoryCount = (catId: MenuCategory | 'all') =>
    catId === 'all'
      ? allItems.length
      : allItems.filter((i) => i.category === catId).length;

  const getItemQtyInBag = (menuItemId: number) =>
    cartItems
      .filter((c) => c.menuItemId === menuItemId)
      .reduce((sum, c) => sum + c.quantity, 0);

  return (
    <section id="menu" className="mx-auto max-w-[1280px] px-4 py-10 sm:px-8">
      <div className="flex flex-col gap-5 border-b border-[#E7E5E0] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#57534E]">
            Browse by Category
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#161413]">
            Explore Full Menu
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search burgers, pasta, shakes..."
              aria-label="Search menu items"
              className="h-10 w-full rounded-lg border border-[#E7E5E0] bg-white pr-3 pl-9 text-sm text-[#161413] placeholder:text-[#78716C] focus:border-[#D61F26] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as MenuSortOption)}
            aria-label="Sort menu dishes"
            className="h-10 cursor-pointer rounded-lg border border-[#E7E5E0] bg-white px-3 text-xs font-semibold text-[#161413] focus:border-[#D61F26] focus:outline-none"
          >
            <option value="featured">Sort: Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="fastest">Fastest Prep</option>
          </select>

          <button
            type="button"
            onClick={onToggleOnlySpicy}
            aria-pressed={onlySpicy}
            className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              onlySpicy
                ? 'border-[#D61F26] bg-[#FEF2F2] text-[#D61F26]'
                : 'border-[#E7E5E0] bg-white text-[#57534E] hover:text-[#161413]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Spicy</span>
          </button>

          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            aria-pressed={onlyFavorites}
            className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              onlyFavorites
                ? 'border-[#D61F26] bg-[#FEF2F2] text-[#D61F26]'
                : 'border-[#E7E5E0] bg-white text-[#57534E] hover:text-[#161413]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-[#D61F26]' : ''}`}
              aria-hidden="true"
            />
            <span>Saved ({favorites.length})</span>
          </button>

          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className="h-10 cursor-pointer rounded-lg border border-[#161413] bg-[#161413] px-3.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              All ({allItems.length})
            </button>
          )}
        </div>
      </div>

      {/* Visual Photo Category Quick-Pick Strip */}
      <div
        role="tablist"
        aria-label="Menu categories"
        className="mt-6 flex gap-3 overflow-x-auto pb-2"
      >
        {CATEGORY_CARDS.map((cat) => {
          const active = selectedCategory === cat.id;
          const count = getCategoryCount(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat.id)}
              className={`group flex w-32 shrink-0 cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 ${
                active
                  ? 'border-[#D61F26] bg-[#FEF2F2] shadow-xs'
                  : 'border-[#E7E5E0] bg-white hover:border-[#161413]'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4F2ED]">
                <img
                  src={cat.thumb}
                  alt={cat.label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <div className="p-2.5">
                <p
                  className={`truncate font-display text-xs font-bold ${
                    active ? 'text-[#D61F26]' : 'text-[#161413]'
                  }`}
                >
                  {cat.label}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] tabular-nums">
                  {count} {count === 1 ? 'item' : 'items'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Menu Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[390px] animate-pulse rounded-2xl border border-[#E7E5E0] bg-white p-4"
            >
              <div className="aspect-[4/3] w-full rounded-xl bg-[#F2F0EB]" />
              <div className="mt-4 h-4 w-1/3 rounded bg-[#F2F0EB]" />
              <div className="mt-2 h-6 w-2/3 rounded bg-[#F2F0EB]" />
              <div className="mt-3 h-10 w-full rounded bg-[#F2F0EB]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-6 text-sm text-[#991B1B]">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E7E5E0] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#161413]">
            No dishes match your active filters
          </p>
          <p className="mt-1 text-sm text-[#57534E]">
            Reset filters or search keywords to explore all {allItems.length} dishes.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSearchChange('');
              if (onlyFavorites) onToggleOnlyFavorites();
              if (onlySpicy) onToggleOnlySpicy();
            }}
            className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg bg-[#161413] px-4 py-2 text-sm font-medium text-white"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => {
            const qtyInBag = getItemQtyInBag(item.id);
            const isSaved = favorites.includes(item.id);
            const categoryLabel =
              item.category === 'sides'
                ? 'Fries & Sides'
                : item.category === 'icecream'
                  ? 'Ice Cream'
                  : item.category === 'drinks'
                    ? 'Beverages'
                    : item.category;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.02, 0.18) }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E7E5E0] bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="relative overflow-hidden bg-[#F4F2ED]">
                    <button
                      type="button"
                      onClick={() => onSelectDish(item)}
                      className="block w-full cursor-pointer text-left"
                    >
                      <DishVisual
                        imageUrl={item.imageUrl}
                        alt={item.name}
                        title={item.name}
                        category={item.category}
                        className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      aria-label={isSaved ? `Remove ${item.name} from saved` : `Save ${item.name}`}
                      aria-pressed={isSaved}
                      className="absolute top-3 right-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-white/90 text-[#161413] shadow-xs backdrop-blur-xs transition-colors hover:bg-white"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isSaved ? 'fill-[#D61F26] text-[#D61F26]' : 'text-[#57534E]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-5 pb-3">
                    <div className="flex items-center gap-2 text-xs text-[#57534E]">
                      <span className="capitalize">{categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.prepMinutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.calories} kcal</span>
                      {item.tagline ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#D61F26]">{item.tagline}</span>
                        </>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectDish(item)}
                      className="mt-1.5 block cursor-pointer text-left font-display text-lg font-bold text-[#161413] transition-colors group-hover:text-[#D61F26]"
                    >
                      {item.name}
                    </button>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#F1EFEA] px-5 py-4">
                  <div>
                    <span className="block text-[11px] text-[#78716C]">
                      {item.sizes.length > 1
                        ? 'Starting from'
                        : item.sizes[0]?.label || 'Standard'}
                    </span>
                    <span className="font-mono text-base font-semibold text-[#161413] tabular-nums">
                      Rs. {item.basePrice.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDish(item)}
                      className="min-h-[40px] cursor-pointer rounded-lg border border-[#E7E5E0] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#161413] transition-colors hover:border-[#161413] whitespace-nowrap shrink-0"
                    >
                      Customize
                    </button>

                    {qtyInBag > 0 ? (
                      <div className="inline-flex min-h-[40px] items-center rounded-lg bg-[#161413] text-white">
                        <button
                          type="button"
                          onClick={() => onDecrementItem(item.id)}
                          aria-label={`Remove one ${item.name}`}
                          className="inline-flex h-10 w-8 cursor-pointer items-center justify-center rounded-l-lg hover:bg-[#292524]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-bold tabular-nums">
                          {qtyInBag}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrementItem(item.id)}
                          aria-label={`Add one more ${item.name}`}
                          className="inline-flex h-10 w-8 cursor-pointer items-center justify-center rounded-r-lg hover:bg-[#292524]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#D61F26] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B3191F] active:scale-[0.98] whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
