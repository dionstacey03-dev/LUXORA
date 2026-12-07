import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  Plus,
  Star,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { matchesDietaryRestrictions } from '../data/dietaryOptions.ts';
import { resolveDishVisual } from '../data/dishImageRegistry.ts';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import {
  createStaggerContainer,
  GRID_ITEM_VARIANTS,
  GRID_VIEWPORT,
  SECTION_HEADER_VARIANTS,
  SECTION_VIEWPORT,
} from '../lib/luxoraMotion.ts';
import type { GuestFeedback, MenuItem } from '../types/luxora.ts';
import { EditorialPlateVisual } from './EditorialPlateVisual.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface ChefsRecommendationsSectionProps {
  onExploreRecommendations: () => void;
}

type CarouselFilterTab = 'all' | 'signatures' | 'favorites' | 'saved';

interface RankedDish {
  dish: MenuItem;
  rating: number;
  ratingFormatted: string;
  compositeScore: number;
}

export function computeDishRating(dish: MenuItem, feedbackList: GuestFeedback[]): number {
  const clampedScore = Math.min(100, Math.max(50, dish.popularityScore || 80));
  const baseRating = 4 + (clampedScore - 50) / 50;

  const dishReviews = feedbackList.filter((fb) => fb.dishId === dish.id);
  if (dishReviews.length === 0) return baseRating;

  const avgReview = dishReviews.reduce((sum, fb) => sum + fb.rating, 0) / dishReviews.length;
  return Math.min(5, Math.max(3.5, baseRating * 0.7 + avgReview * 0.3));
}

export function computeRecommendationRank(dish: MenuItem, feedbackList: GuestFeedback[]): number {
  const ratingScore = computeDishRating(dish, feedbackList) * 20; // 80..100 scale
  const chefWeight = dish.isChefSpecial ? 3 : 0;
  const bestSellerWeight = dish.isBestSeller ? 2.5 : 0;
  const specialWeight = dish.isTodaysSpecial ? 1.5 : 0;
  return ratingScore + chefWeight + bestSellerWeight + specialWeight;
}

export const ChefsRecommendationsSection: React.FC<ChefsRecommendationsSectionProps> = ({
  onExploreRecommendations,
}) => {
  const {
    menuItems,
    feedbackList,
    language,
    currency,
    favorites,
    toggleFavorite,
    addToCart,
    openDishDetail,
    dietaryPrefs,
    setSettingsOpen,
  } = useLuxora();

  const t = TRANSLATIONS[language];
  const trackRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<CarouselFilterTab>('all');
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  const curatedDishes = useMemo<RankedDish[]>(() => {
    const culinaryCategories = new Set(['food', 'desserts', 'bakery', 'short_eats']);

    const dietaryPool = menuItems.filter(
      (item) =>
        item.available &&
        culinaryCategories.has(item.category) &&
        matchesDietaryRestrictions(item.dietary, dietaryPrefs)
    );

    const tabFiltered = dietaryPool.filter((item) => {
      if (activeTab === 'signatures') return Boolean(item.isChefSpecial);
      if (activeTab === 'favorites') return Boolean(item.isBestSeller || favorites.includes(item.id));
      if (activeTab === 'saved') return favorites.includes(item.id);
      return Boolean(item.isChefSpecial || item.isBestSeller || item.popularityScore >= 94);
    });

    const sourceList =
      activeTab !== 'saved' && dietaryPrefs.length > 0 && tabFiltered.length < 3
        ? dietaryPool
        : tabFiltered;

    return sourceList
      .map((dish) => {
        const rating = computeDishRating(dish, feedbackList);
        const compositeScore = computeRecommendationRank(dish, feedbackList);
        return {
          dish,
          rating,
          ratingFormatted: rating.toFixed(2),
          compositeScore,
        };
      })
      .sort((a, b) => {
        if (Math.abs(b.compositeScore - a.compositeScore) > 0.01) {
          return b.compositeScore - a.compositeScore;
        }
        return b.dish.popularityScore - a.dish.popularityScore;
      })
      .slice(0, 10);
  }, [menuItems, feedbackList, activeTab, favorites, dietaryPrefs]);

  const syncScrollMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(maxScroll > 8 && el.scrollLeft < maxScroll - 8);
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 1);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: 'smooth' });
    const timer = window.setTimeout(syncScrollMetrics, 120);
    const observer = new ResizeObserver(syncScrollMetrics);
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [curatedDishes.length, activeTab, syncScrollMetrics]);

  const scrollCarousel = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  if (curatedDishes.length === 0 && activeTab !== 'saved' && dietaryPrefs.length === 0) return null;

  return (
    <section
      aria-labelledby="chefs-recommendations-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
    >
      {/* Editorial Section Header & Carousel Navigation Controls */}
      <motion.div
        variants={SECTION_HEADER_VARIANTS}
        initial="hidden"
        whileInView="visible"
        viewport={SECTION_VIEWPORT}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8"
      >
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
            03. Curated Culinary Highlights
          </p>
          <h2
            id="chefs-recommendations-heading"
            className="font-display text-3xl sm:text-5xl font-semibold leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Chef&apos;s Recommendations
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#4F4A43] dark:text-[#CFC8BC] max-w-2xl">
            {dietaryPrefs.length > 0 ? (
              <>
                Filtered for your dietary profile ({dietaryPrefs.join(' · ')}).{' '}
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
                >
                  Adjust in Settings
                </button>
              </>
            ) : (
              'Top-rated signature creations and guest-favorited plates from our ten global kitchens.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 sm:gap-4">
          {/* Collection Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter chef's recommendations"
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFEAE0] dark:bg-[#171717] border border-black/8 dark:border-white/8"
          >
            {(
              [
                { id: 'all', label: 'Top Rated' },
                { id: 'signatures', label: "Chef's Picks" },
                { id: 'favorites', label: 'Most Favorited' },
                { id: 'saved', label: `Saved (${favorites.length})` },
              ] as Array<{ id: CarouselFilterTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]'
                      : 'text-[#4F4A43] dark:text-[#CFC8BC] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Prev / Next Carousel Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollCarousel('prev')}
              disabled={!canScrollLeft}
              aria-label="Previous recommended dishes"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] hover:border-[#9A7B3E] dark:hover:border-[#D6B779] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('next')}
              disabled={!canScrollRight}
              aria-label="Next recommended dishes"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] hover:border-[#9A7B3E] dark:hover:border-[#D6B779] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Empty State when Saved tab or combined dietary filter has 0 matches */}
      {curatedDishes.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 text-center">
          <p className="font-display text-2xl font-semibold mb-1.5">
            {activeTab === 'saved'
              ? 'No Saved Favorites Yet'
              : 'No Chef Highlights Match All Selected Restrictions'}
          </p>
          <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-4">
            {activeTab === 'saved'
              ? 'Tap the heart icon on any dish to curate your personal tasting shortlist here.'
              : 'Update your dietary preferences in User Settings to view matching curated recommendations.'}
          </p>
          <button
            type="button"
            onClick={() => (activeTab === 'saved' ? setActiveTab('all') : setSettingsOpen(true))}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
          >
            {activeTab === 'saved' ? 'View Top-Rated Highlights' : 'Open User Settings'}
          </button>
        </div>
      ) : (
        <div className="relative">
          {/* Horizontally Scrolling Snap Carousel */}
          <div
            ref={trackRef}
            onScroll={syncScrollMetrics}
            tabIndex={0}
            aria-label="Chef's Recommendations horizontal carousel"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                scrollCarousel('next');
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                scrollCarousel('prev');
              }
            }}
            className="overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pt-1 pb-5 focus:outline-none"
          >
            <motion.div
              key={`${activeTab}:${dietaryPrefs.join('|')}`}
              variants={createStaggerContainer(0.065, 0.04)}
              initial="hidden"
              whileInView="visible"
              viewport={GRID_VIEWPORT}
              className="flex gap-6 w-max"
            >
              {curatedDishes.map(({ dish, ratingFormatted }, idx) => {
                const visual = resolveDishVisual(dish);
                const isFav = favorites.includes(dish.id);
                const tagLabel = dish.isChefSpecial
                  ? t.chefSpecial
                  : dish.isBestSeller
                    ? t.bestSeller
                    : t.todaysSpecial;

                return (
                  <motion.article
                    key={dish.id}
                    variants={GRID_ITEM_VARIANTS}
                    className="w-[83vw] sm:w-[344px] lg:w-[374px] shrink-0 snap-start flex"
                  >
                    <div className="group w-full flex flex-col bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 hover:border-[#9A7B3E]/55 dark:hover:border-[#D6B779]/55 rounded-xl overflow-hidden shadow-[0_3px_14px_-5px_rgba(16,16,16,0.08)] hover:shadow-[0_18px_40px_-14px_rgba(16,16,16,0.16)] dark:shadow-none dark:hover:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.72)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5">
                  {/* Visual Media Frame with Smooth Zoom */}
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
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent opacity-85 group-hover:opacity-95 transition-opacity duration-300 pointer-events-none" />
                      </>
                    ) : (
                      <EditorialPlateVisual
                        dishName={dish.name}
                        cuisine={dish.cuisine}
                        spec={visual.spec}
                      />
                    )}

                    {/* Top-Left Subtle Rank Text */}
                    <div className="absolute top-3 left-3.5 z-10 pointer-events-none">
                      <span className="font-mono-num text-[11px] font-medium tracking-widest text-[#F8F5EF]/90 drop-shadow-sm">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Top-Right Save Toggle */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(dish.id);
                      }}
                      aria-label={
                        isFav ? `Remove ${dish.name} from favorites` : `Save ${dish.name} to favorites`
                      }
                      className="absolute top-3 right-3 z-10 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-black/50 backdrop-blur-md text-white hover:bg-black/75 border border-white/15 transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 transition-transform duration-200 group-hover:scale-105 ${
                          isFav ? 'fill-[#D6B779] text-[#D6B779]' : 'text-white'
                        }`}
                      />
                    </button>

                    {/* Subtle Bottom-Left Rating Strip on Photography */}
                    {visual.kind === 'photo' && (
                      <div className="absolute bottom-3 left-3.5 right-3.5 z-10 flex items-center justify-between text-[11px] text-[#F8F5EF]/95 pointer-events-none">
                        <span className="inline-flex items-center gap-1 font-mono-num font-medium">
                          <Star className="w-3.5 h-3.5 fill-[#D6B779] text-[#D6B779]" />
                          {ratingFormatted}
                        </span>
                        <span className="tracking-wider uppercase text-[10px] text-[#D6B779]">
                          {tagLabel}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-col flex-1 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-[11px] tracking-wide text-[#6B655C] dark:text-[#A9A295] mb-2 truncate">
                      <span className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#D6B779]">
                        {dish.cuisine}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#171717] dark:text-[#F8F5EF]">
                        <Star className="w-3 h-3 fill-[#9A7B3E] text-[#9A7B3E] dark:fill-[#D6B779] dark:text-[#D6B779]" />
                        {ratingFormatted}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{dish.prepTimeMinutes} min</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openDishDetail(dish)}
                      className="text-left focus-visible:outline-2 focus-visible:outline-[#D6B779] rounded cursor-pointer"
                    >
                      <h3 className="font-display text-[1.45rem] font-semibold leading-[1.2] text-[#171717] dark:text-[#F8F5EF] group-hover:text-[#9A7B3E] dark:group-hover:text-[#D6B779] transition-colors">
                        {dish.name}
                      </h3>
                    </button>

                    <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#4F4A43] dark:text-[#C4BDB1] line-clamp-2 flex-1">
                      {dish.description}
                    </p>

                    <div className="mt-3.5 flex items-center gap-2 text-xs text-[#6B655C] dark:text-[#969086] truncate">
                      {dish.spiceLevel !== 'none' && (
                        <>
                          <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#E69A5C] font-medium capitalize shrink-0">
                            <Flame className="w-3 h-3" /> {dish.spiceLevel}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="truncate">{dish.ingredients.slice(0, 3).join(' · ')}</span>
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
                          onClick={() => addToCart(dish)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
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
              })}
            </motion.div>
          </div>

          {/* Sleek Scroll Progress & Full Collection Link Bar */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <div className="relative h-[2px] flex-1 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="absolute inset-0 bg-[#9A7B3E] dark:bg-[#D6B779] transition-transform duration-150 ease-out"
                  style={{
                    transform: `scaleX(${Math.max(0.18, scrollProgress)})`,
                    transformOrigin: 'left',
                  }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086] whitespace-nowrap">
                {curatedDishes.length} Curated Picks
              </span>
            </div>

            <button
              type="button"
              onClick={onExploreRecommendations}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <span>Explore Full Chef&apos;s Collection</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
