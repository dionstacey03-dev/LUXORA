import React, { useEffect, useMemo, useState } from 'react';
import { Heart, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { DIETARY_OPTIONS, matchesDietaryRestrictions } from '../data/dietaryOptions.ts';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import type { CuisineType, MenuCategory, MenuItem } from '../types/luxora.ts';
import { DishCard } from './DishCard.tsx';

export type SortOption = 'popularity' | 'price_asc' | 'price_desc';
export type SpotlightFilter = 'none' | 'chef' | 'bestseller' | 'seasonal' | 'today' | 'favorites';

interface MenuExplorerProps {
  initialCuisine: CuisineType | 'All';
  initialSpotlight?: SpotlightFilter;
}

const CATEGORIES: Array<MenuCategory | 'all'> = [
  'all',
  'food',
  'short_eats',
  'bakery',
  'hot_drinks',
  'cold_drinks',
  'fresh_juices',
  'mocktails',
  'signature_beverages',
  'desserts',
];

const CUISINES: Array<CuisineType | 'All'> = [
  'All',
  'Sri Lankan',
  'Italian',
  'Chinese',
  'Japanese',
  'Indian',
  'Thai',
  'Continental',
  'Middle Eastern',
  'Mexican',
  'Korean',
  'Short Eats & Bakery',
  'Beverages',
  'Desserts',
];

export const MenuExplorer: React.FC<MenuExplorerProps> = ({
  initialCuisine,
  initialSpotlight = 'none',
}) => {
  const {
    menuItems,
    menuLoading,
    language,
    currency,
    favorites,
    recentlyViewed,
    dietaryPrefs,
    toggleDietaryPref,
    clearDietaryPrefs,
    setSettingsOpen,
    openDishDetail,
    addToCart,
    navigateTo,
  } = useLuxora();

  const t = TRANSLATIONS[language];

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'all'>('all');
  const [selectedCuisine, setSelectedCuisine] = useState<CuisineType | 'All'>(initialCuisine);
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [spotlight, setSpotlight] = useState<SpotlightFilter>(initialSpotlight);
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [showFilters, setShowFilters] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCuisine(initialCuisine);
    setSelectedCategory('all');
  }, [initialCuisine]);

  useEffect(() => {
    setSpotlight(initialSpotlight);
  }, [initialSpotlight]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems
      .filter((item) => {
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
        if (selectedCuisine !== 'All' && item.cuisine !== selectedCuisine) return false;
        if (item.priceLkr > maxPrice) return false;

        if (!matchesDietaryRestrictions(item.dietary, dietaryPrefs)) return false;

        if (spotlight === 'chef' && !item.isChefSpecial) return false;
        if (spotlight === 'bestseller' && !item.isBestSeller) return false;
        if (spotlight === 'seasonal' && !item.isSeasonal) return false;
        if (spotlight === 'today' && !item.isTodaysSpecial) return false;
        if (spotlight === 'favorites' && !favorites.includes(item.id)) return false;

        if (q) {
          const hay = `${item.name} ${item.cuisine} ${item.description} ${item.ingredients.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.priceLkr - b.priceLkr;
        if (sortBy === 'price_desc') return b.priceLkr - a.priceLkr;
        return b.popularityScore - a.popularityScore;
      });
  }, [menuItems, selectedCategory, selectedCuisine, maxPrice, dietaryPrefs, spotlight, favorites, search, sortBy]);

  const recentItems = useMemo(
    () =>
      recentlyViewed
        .map((id) => menuItems.find((m) => m.id === id))
        .filter((item): item is MenuItem => Boolean(item))
        .slice(0, 4),
    [recentlyViewed, menuItems]
  );

  const personalizedRecs = useMemo(() => {
    const favCuisines = new Set(
      favorites
        .map((id) => menuItems.find((m) => m.id === id)?.cuisine)
        .filter(Boolean)
    );
    return menuItems
      .filter(
        (m) =>
          m.available &&
          !favorites.includes(m.id) &&
          matchesDietaryRestrictions(m.dietary, dietaryPrefs)
      )
      .filter((m) => (favCuisines.size > 0 ? favCuisines.has(m.cuisine) : m.isChefSpecial))
      .slice(0, 3);
  }, [favorites, menuItems, dietaryPrefs]);

  const resetAll = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedCuisine('All');
    setSpotlight('none');
    setMaxPrice(20000);
    setSortBy('popularity');
    if (dietaryPrefs.length > 0) {
      clearDietaryPrefs();
    }
  };

  const addPackageToCart = (ids: string[]) => {
    ids.forEach((id) => {
      const found = menuItems.find((m) => m.id === id);
      if (found) addToCart(found, 1);
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-black/10 dark:border-white/10">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
            International Gastronomy &amp; Beverages
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            The LUXORA Menu
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigateTo('concierge')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#9A7B3E]/40 dark:border-[#D6B779]/40 text-[#9A7B3E] dark:text-[#D6B779] hover:bg-[#9A7B3E]/10 dark:hover:bg-[#D6B779]/10 transition-colors self-start md:self-auto cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ask AI Concierge for Pairing Advice</span>
        </button>
      </div>

      {/* Sticky Category Rail */}
      <div className="sticky top-16 z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-[#F8F5EF]/95 dark:bg-[#101010]/95 backdrop-blur-md border-b border-black/8 dark:border-white/8">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]'
                    : 'bg-white dark:bg-[#171717] text-[#4F4A43] dark:text-[#CFC8BC] border border-black/10 dark:border-white/10 hover:border-[#D6B779]'
                }`}
              >
                {t.categories[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Controls */}
      <div className="mt-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B655C] dark:text-[#969086]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#171717] border border-black/12 dark:border-white/12 focus:outline-none focus:border-[#D6B779]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCuisine}
              onChange={(e) => setSelectedCuisine(e.target.value as CuisineType | 'All')}
              aria-label="Filter by cuisine"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#171717] border border-black/12 dark:border-white/12 focus:outline-none focus:border-[#D6B779]"
            >
              {CUISINES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? t.allCuisines : c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort dishes"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#171717] border border-black/12 dark:border-white/12 focus:outline-none focus:border-[#D6B779]"
            >
              <option value="popularity">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#171717] hover:border-[#D6B779] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Spotlight Quick Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'none', label: 'All Highlights' },
              { id: 'chef', label: "Chef's Recommendations" },
              { id: 'bestseller', label: 'Best Sellers' },
              { id: 'today', label: "Today's Special" },
              { id: 'seasonal', label: 'Seasonal' },
              { id: 'favorites', label: `Favorites (${favorites.length})` },
            ] as Array<{ id: SpotlightFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSpotlight(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                spotlight === tab.id
                  ? 'bg-[#9A7B3E] text-white dark:bg-[#D6B779] dark:text-[#101010]'
                  : 'bg-black/5 dark:bg-white/5 text-[#4F4A43] dark:text-[#CFC8BC] hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              {tab.id === 'favorites' && <Heart className="w-3 h-3 inline mr-1" />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Expandable Dietary & Price Range Panel */}
        {showFilters && (
          <div className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                  Dietary Preferences
                </p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="text-[11px] font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
                >
                  Synced with User Settings
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {DIETARY_OPTIONS.map(({ tag }) => {
                  const active = dietaryPrefs.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleDietaryPref(tag)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/15 dark:bg-[#D6B779]/20 text-[#171717] dark:text-[#F8F5EF]'
                          : 'border-black/12 dark:border-white/12 text-[#4F4A43] dark:text-[#CFC8BC]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                  Maximum Price Ceiling
                </p>
                <span className="font-mono-num text-sm font-medium">
                  {formatPrice(maxPrice, currency, language)}
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={20000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#D6B779]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Curated Meal Packages */}
      {selectedCategory === 'all' && selectedCuisine === 'All' && !search && spotlight === 'none' && (
        <section className="mt-10 p-6 rounded-xl bg-[#F2EDE3] dark:bg-[#141414] border border-black/8 dark:border-white/8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9A7B3E] dark:text-[#D6B779]">
                Curated Multi-Course Packages
              </p>
              <h2 className="font-display text-2xl font-semibold">Complete Dining Combinations</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: 'Ceylon Royal Tasting',
                items: ['sri-devilled-prawns', 'sri-lamprais', 'sri-watalappan', 'sig-saffron-elixir'],
                note: 'Devilled Prawns · Lamprais · Kithul Watalappan · Saffron Elixir',
              },
              {
                title: 'Michelin Wagyu & Truffle Course',
                items: ['ita-bruschetta', 'con-wagyu-steak', 'des-fondant', 'sig-obsidian-tonic'],
                note: 'Burrata Bruschetta · A5 Wagyu · Chocolate Fondant · Espresso Tonic',
              },
              {
                title: 'Colombo Afternoon Short Eats & Tea',
                items: ['se-fish-roll', 'se-chicken-pastry', 'bak-croissant', 'bev-tea'],
                note: 'Mackerel Fish Roll · Butter Chicken Pastry · Croissant · Silver Tips Tea',
              },
            ].map((pkg) => (
              <div
                key={pkg.title}
                className="p-4 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-xl font-semibold">{pkg.title}</h3>
                  <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-1 leading-relaxed">{pkg.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addPackageToCart(pkg.items)}
                  className="mt-4 w-full py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 cursor-pointer"
                >
                  Add Complete Course to Order
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active User Dietary Preferences Banner */}
      {dietaryPrefs.length > 0 && (
        <div className="mt-6 px-4 py-3 rounded-xl bg-[#EFEAE0] dark:bg-[#171717] border border-[#9A7B3E]/30 dark:border-[#D6B779]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#171717] dark:text-[#F8F5EF]">
            <span className="font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
              Dietary Filter Active:
            </span>
            <span>{dietaryPrefs.join(' · ')}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline whitespace-nowrap cursor-pointer"
            >
              Edit in Settings
            </button>
            <button
              type="button"
              onClick={clearDietaryPrefs}
              className="font-medium text-[#6B655C] dark:text-[#969086] hover:text-[#171717] dark:hover:text-white whitespace-nowrap cursor-pointer"
            >
              Clear Restrictions
            </button>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="mt-8 mb-5 flex items-center justify-between text-xs text-[#6B655C] dark:text-[#969086]">
        <span className="font-mono-num">
          Showing {filteredMenu.length} culinary selection{filteredMenu.length === 1 ? '' : 's'}
        </span>
        {(search || selectedCategory !== 'all' || selectedCuisine !== 'All' || spotlight !== 'none' || maxPrice < 20000 || dietaryPrefs.length > 0) && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
          </button>
        )}
      </div>

      {/* Menu Grid */}
      {menuLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-96 rounded-xl bg-black/5 dark:bg-white/5 animate-pulse border border-black/8 dark:border-white/8"
            />
          ))}
        </div>
      ) : filteredMenu.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8">
          <p className="font-display text-2xl font-semibold mb-2">No matching selections found</p>
          <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-5">
            Adjust your dietary filters, price ceiling, or search query to explore our full culinary repertoire.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMenu.map((dish, idx) => (
            <DishCard key={dish.id} dish={dish} index={idx} />
          ))}
        </div>
      )}

      {/* Recently Viewed & Personalized Recommendations */}
      {(recentItems.length > 0 || personalizedRecs.length > 0) && (
        <section className="mt-16 pt-12 border-t border-black/10 dark:border-white/10 space-y-10">
          {recentItems.length > 0 && (
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-4">Recently Viewed</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recentItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDishDetail(item)}
                    className="text-left p-4 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 hover:border-[#D6B779] transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[#9A7B3E] dark:text-[#D6B779]">{item.cuisine}</p>
                    <p className="font-display text-lg font-semibold mt-0.5 truncate">{item.name}</p>
                    <p className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086] mt-1">
                      {formatPrice(item.priceLkr, currency, language)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {personalizedRecs.length > 0 && (
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-4">
                Tailored to Your Palate
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {personalizedRecs.map((dish, idx) => (
                  <DishCard key={dish.id} dish={dish} index={idx} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
