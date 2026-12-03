import { useState } from 'react';
import { Flame, Utensils, CupSoda, Sparkles } from 'lucide-react';
import type { MenuCategory } from '../types';

interface DishVisualProps {
  imageUrl: string | null;
  alt: string;
  title: string;
  category: MenuCategory;
  className?: string;
}

export function DishVisual({
  imageUrl,
  alt,
  title,
  category,
  className = 'aspect-[4/3] w-full',
}: DishVisualProps) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  const paletteMap: Record<MenuCategory, { bg: string; accent: string; label: string }> = {
    pizza: { bg: 'from-[#291714] to-[#4A1C17]', accent: '#F59E0B', label: 'Stone-Baked Dough' },
    burgers: { bg: 'from-[#2A1D12] to-[#523018]', accent: '#FBBF24', label: 'Double Crunch' },
    wraps: { bg: 'from-[#1F241B] to-[#3B422A]', accent: '#A3E635', label: 'Charcoal Saj' },
    pasta: { bg: 'from-[#282018] to-[#4D3A26]', accent: '#FCD34D', label: 'Creamy Alfredo' },
    sides: { bg: 'from-[#261D15] to-[#4A351E]', accent: '#F97316', label: 'Kitchen Side' },
    deals: { bg: 'from-[#2C1111] to-[#651616]', accent: '#FCA5A5', label: 'Signature Feast' },
    drinks: { bg: 'from-[#102329] to-[#1A3B44]', accent: '#38BDF8', label: 'Chilled Pour' },
    shakes: { bg: 'from-[#2D1821] to-[#58263B]', accent: '#F9A8D4', label: 'Thick Shake' },
    icecream: { bg: 'from-[#2A2118] to-[#4D3928]', accent: '#FDE68A', label: 'Artisan Gelato' },
    cakes: { bg: 'from-[#261515] to-[#4A2220]', accent: '#FCA5A5', label: 'Warm Dessert' },
  };

  const theme = paletteMap[category] || paletteMap.sides;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${theme.bg} p-5 text-white ${className}`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -bottom-6 h-36 w-36 opacity-15"
        viewBox="0 0 120 120"
        fill="none"
      >
        <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="60" cy="60" r="28" stroke="currentColor" strokeWidth="2" />
      </svg>

      <div className="flex items-center justify-between text-xs font-medium text-white/75">
        <span>{theme.label}</span>
        {category === 'drinks' ? (
          <CupSoda className="h-4 w-4" aria-hidden="true" />
        ) : category === 'sides' ? (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        ) : category === 'deals' ? (
          <Flame className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Utensils className="h-4 w-4" aria-hidden="true" />
        )}
      </div>

      <div>
        <div
          className="mb-2 h-0.5 w-8"
          style={{ backgroundColor: theme.accent }}
        />
        <p className="font-display text-lg font-bold leading-snug text-white">
          {title}
        </p>
      </div>
    </div>
  );
}
