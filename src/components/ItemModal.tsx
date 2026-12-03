import { Minus, Plus, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { CartItem, MenuItem } from '../types';
import { DishVisual } from './DishVisual';

interface ItemModalProps {
  item: MenuItem;
  onClose: () => void;
  onAddToBag: (cartItem: CartItem) => void;
}

const EXTRA_CHEESE_PRICE = 150;
const MEAL_UPGRADE_PRICE = 260;

export function ItemModal({ item, onClose, onAddToBag }: ItemModalProps) {
  const [selectedSize, setSelectedSize] = useState(
    item.sizes[0]?.label || 'Standard'
  );
  const [spiceChoice, setSpiceChoice] = useState<'Mild' | 'Medium' | 'Hot'>(
    item.spiceLevel
  );
  const [extraCheese, setExtraCheese] = useState(false);
  const [mealUpgrade, setMealUpgrade] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const sizeObj =
    item.sizes.find((s) => s.label === selectedSize) ||
    item.sizes[0] || { label: 'Standard', price: item.basePrice };

  const isSweetOrDrink =
    item.category === 'drinks' ||
    item.category === 'shakes' ||
    item.category === 'icecream' ||
    item.category === 'cakes';

  const showMealUpgrade =
    item.category === 'burgers' ||
    item.category === 'wraps' ||
    item.category === 'pasta' ||
    item.category === 'pizza';

  const unitPrice =
    sizeObj.price +
    (extraCheese ? EXTRA_CHEESE_PRICE : 0) +
    (mealUpgrade ? MEAL_UPGRADE_PRICE : 0);
  const lineTotal = unitPrice * quantity;

  const handleConfirm = () => {
    const cartKey = `${item.id}::${sizeObj.label}::${spiceChoice}::${
      extraCheese ? 'cheese' : 'plain'
    }::${mealUpgrade ? 'meal' : 'solo'}`;
    onAddToBag({
      cartKey,
      menuItemId: item.id,
      name: item.name,
      category: item.category,
      selectedSize: sizeObj.label,
      spiceChoice,
      extraCheese,
      mealUpgrade,
      unitPrice,
      quantity,
      imageUrl: item.imageUrl,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E7E5E0] bg-white shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close customization dialog"
          className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E7E5E0] bg-white/95 text-[#141312] hover:bg-[#FAF9F6]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5">
            <DishVisual
              imageUrl={item.imageUrl}
              alt={item.name}
              title={item.name}
              category={item.category}
              className="h-56 w-full md:h-full"
            />
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-7">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#57534E]">
                <span className="capitalize">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{item.prepMinutes} min</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{item.calories} kcal</span>
              </div>

              <h3
                id="dish-modal-title"
                className="mt-1 font-display text-2xl font-bold text-[#141312]"
              >
                {item.name}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                {item.description}
              </p>

              {/* Size Selector */}
              <div className="mt-5">
                <label className="block text-xs font-semibold text-[#141312]">
                  Select Size / Portion
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {item.sizes.map((size) => {
                    const active = size.label === sizeObj.label;
                    return (
                      <button
                        key={size.label}
                        type="button"
                        onClick={() => setSelectedSize(size.label)}
                        className={`flex min-h-[42px] cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#C81E1E] bg-[#FEF2F2] text-[#C81E1E]'
                            : 'border-[#E7E5E0] bg-white text-[#141312] hover:border-[#A8A29E]'
                        }`}
                      >
                        <span className="truncate">{size.label}</span>
                        <span className="font-mono tabular-nums">
                          Rs. {size.price.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spice Level (Savory dishes only) */}
              {!isSweetOrDrink && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-[#141312]">
                    Heat Preference
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['Mild', 'Medium', 'Hot'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSpiceChoice(level)}
                        className={`min-h-[38px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          spiceChoice === level
                            ? 'border-[#141312] bg-[#141312] text-white'
                            : 'border-[#E7E5E0] bg-white text-[#57534E] hover:text-[#141312]'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              {!isSweetOrDrink && (
                <div className="mt-4 space-y-2">
                  {showMealUpgrade && (
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#141312]">
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={mealUpgrade}
                          onChange={(e) => setMealUpgrade(e.target.checked)}
                          className="h-4 w-4 accent-[#C81E1E]"
                        />
                        <span>Make it a Meal (Regular Fries + Chilled Drink)</span>
                      </span>
                      <span className="font-mono text-[#57534E] tabular-nums">
                        +Rs. {MEAL_UPGRADE_PRICE}
                      </span>
                    </label>
                  )}

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#141312]">
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={extraCheese}
                        onChange={(e) => setExtraCheese(e.target.checked)}
                        className="h-4 w-4 accent-[#C81E1E]"
                      />
                      <span>Extra Melted Mozzarella / Dip Pot</span>
                    </span>
                    <span className="font-mono text-[#57534E] tabular-nums">
                      +Rs. {EXTRA_CHEESE_PRICE}
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E7E5E0] pt-4">
              <div className="inline-flex items-center rounded-lg border border-[#E7E5E0] bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-[#141312] hover:bg-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-[#141312] hover:bg-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 min-h-[44px] cursor-pointer rounded-lg bg-[#C81E1E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A61818] whitespace-nowrap"
              >
                Add to Bag · Rs. {lineTotal.toLocaleString()}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
