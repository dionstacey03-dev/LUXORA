import React, { useMemo } from 'react';
import { Flame, Heart, Plus, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { resolveDishVisual } from '../data/dishImageRegistry.ts';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import { GRID_ITEM_VARIANTS, GRID_VIEWPORT, LUXORA_EASE } from '../lib/luxoraMotion.ts';
import type { MenuItem } from '../types/luxora.ts';
import { EditorialPlateVisual } from './EditorialPlateVisual.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface DishCardProps {
  dish: MenuItem;
  index?: number;
  ratingLabel?: string;
  /** When true, entrance timing is orchestrated by a parent Framer Motion stagger container. */
  orchestrated?: boolean;
}

const SPICE_LABELS: Record<MenuItem['spiceLevel'], string> = {
  none: 'Mild & Aromatic',
  mild: 'Gentle Spice',
  medium: 'Medium Spice',
  hot: 'Spiced Hot',
  fiery: 'Fiery Heat',
};

export const DishCard: React.FC<DishCardProps> = ({
  dish,
  index = 0,
  ratingLabel,
  orchestrated = false,
}) => {
  const { language, currency, favorites, toggleFavorite, addToCart, openDishDetail } = useLuxora();
  const t = TRANSLATIONS[language];
  const isFav = favorites.includes(dish.id);

  const visual = useMemo(() => resolveDishVisual(dish), [dish]);

  const highlightLabel = dish.isTodaysSpecial
    ? t.todaysSpecial
    : dish.isChefSpecial
      ? t.chefSpecial
      : dish.isBestSeller
        ? t.bestSeller
        : null;

  const spiceTint =
    dish.spiceLevel === 'fiery' || dish.spiceLevel === 'hot'
      ? 'text-[#B45309] dark:text-[#E69A5C]'
      : 'text-[#6B655C] dark:text-[#969086]';

  const motionProps = orchestrated
    ? { variants: GRID_ITEM_VARIANTS }
    : {
        initial: { opacity: 0, y: 18, scale: 0.985 },
        whileInView: { opacity: 1, y: 0, scale: 1 },
        viewport: GRID_VIEWPORT,
        transition: {
          duration: 0.44,
          delay: Math.min((index % 3) * 0.07, 0.21),
          ease: LUXORA_EASE,
        },
      };

  return (
    <motion.article {...motionProps} className="flex">
      <div className="group w-full flex flex-col bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 hover:border-[#9A7B3E]/45 dark:hover:border-[#D6B779]/45 rounded-xl overflow-hidden shadow-[0_2px_10px_-4px_rgba(16,16,16,0.06)] hover:shadow-[0_14px_34px_-12px_rgba(16,16,16,0.14)] dark:shadow-none dark:hover:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-0.5">
        <div
          onClick={() => openDishDetail(dish)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECE6DA] dark:bg-[#1C1B18] cursor-pointer border-b border-black/6 dark:border-white/6"
        >
        {visual.kind === 'photo' ? (
          <>
            <ResilientImage
              src={visual.src}
              alt={visual.alt}
              objectPosition={visual.objectPosition}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent pointer-events-none" />
          </>
        ) : (
          <EditorialPlateVisual
            dishName={dish.name}
            cuisine={dish.cuisine}
            spec={visual.spec}
          />
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(dish.id);
          }}
          aria-label={isFav ? `Remove ${dish.name} from favorites` : `Save ${dish.name} to favorites`}
          className="absolute top-3 right-3 z-10 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-black/50 backdrop-blur-md text-white hover:bg-black/75 border border-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-[#D6B779]"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#D6B779] text-[#D6B779]' : 'text-white'}`} />
        </button>

        {!dish.available && (
          <div className="absolute inset-0 z-10 bg-black/65 backdrop-blur-[1px] flex items-center justify-center">
            <span className="text-xs font-medium tracking-[0.2em] uppercase text-[#F8F5EF]">
              Currently Unavailable
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[11px] tracking-wide text-[#6B655C] dark:text-[#A9A295] mb-2 truncate">
          <span className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#D6B779]">
            {dish.cuisine}
          </span>
          {ratingLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#171717] dark:text-[#F8F5EF]">
                <Star className="w-3 h-3 fill-[#9A7B3E] text-[#9A7B3E] dark:fill-[#D6B779] dark:text-[#D6B779]" />
                {ratingLabel}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{dish.prepTimeMinutes} min</span>
          {highlightLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#171717] dark:text-[#F8F5EF]/85 font-medium truncate">
                {highlightLabel}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => openDishDetail(dish)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#D6B779] rounded"
        >
          <h3 className="font-display text-[1.45rem] font-semibold leading-[1.2] text-[#171717] dark:text-[#F8F5EF] group-hover:text-[#9A7B3E] dark:group-hover:text-[#D6B779] transition-colors">
            {dish.name}
          </h3>
        </button>

        <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#4F4A43] dark:text-[#C4BDB1] line-clamp-2 flex-1">
          {dish.description}
        </p>

        <div className="mt-3.5 text-xs flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#6B655C] dark:text-[#969086]">
          <span className={`inline-flex items-center gap-1 font-medium ${spiceTint}`}>
            {dish.spiceLevel !== 'none' && <Flame className="w-3 h-3 shrink-0" />}
            <span>{SPICE_LABELS[dish.spiceLevel]}</span>
          </span>
          {dish.dietary.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{dish.dietary.slice(0, 2).join(' · ')}</span>
            </>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-3">
          <span className="font-mono-num text-base font-semibold text-[#171717] dark:text-[#F8F5EF] whitespace-nowrap">
            {formatPrice(dish.priceLkr, currency, language)}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openDishDetail(dish)}
              className="min-h-[38px] px-3 py-2 text-xs font-medium text-[#4F4A43] dark:text-[#CFC8BC] hover:text-[#171717] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.viewDetails}
            </button>
            <button
              type="button"
              disabled={!dish.available}
              onClick={() => addToCart(dish)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addToCart}</span>
            </button>
          </div>
        </div>
      </div>
      </div>
    </motion.article>
  );
};
