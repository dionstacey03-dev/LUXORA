import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Globe, MapPin, Phone, SlidersHorizontal, Star, Utensils } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { matchesDietaryRestrictions } from '../data/dietaryOptions.ts';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import {
  IMG_HERO,
  IMG_SHOWCASE_BEVERAGE,
  IMG_SHOWCASE_CEYLON_PLATTER,
  IMG_SHOWCASE_STEAK,
} from '../data/menuCatalog.ts';
import {
  createStaggerContainer,
  GRID_ITEM_VARIANTS,
  GRID_VIEWPORT,
  LIST_ROW_VARIANTS,
  SECTION_HEADER_VARIANTS,
  SECTION_VIEWPORT,
  SHOWCASE_MEDIA_VARIANTS,
} from '../lib/luxoraMotion.ts';
import type { CuisineType, CurrencyCode, LanguageCode } from '../types/luxora.ts';
import {
  ChefsRecommendationsSection,
  computeRecommendationRank,
} from './ChefsRecommendationsSection.tsx';
import { DishCard } from './DishCard.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface HomePageProps {
  onSelectCuisine: (cuisine: CuisineType | 'All') => void;
  onExploreRecommendations?: () => void;
}

const CUISINE_SHOWCASE: Array<{ name: CuisineType; origin: string; note: string }> = [
  { name: 'Sri Lankan', origin: 'Colombo & Jaffna', note: 'Lagoon crab, lamprais & Ceylon spice' },
  { name: 'Continental', origin: 'European Grill', note: 'A5 Wagyu, rack of lamb & Dover sole' },
  { name: 'Japanese', origin: 'Kyoto & Tokyo', note: 'Omakase nigiri, sashimi & ramen' },
  { name: 'Italian', origin: 'Piedmont & Naples', note: 'Black truffle risotto & sourdough pizza' },
  { name: 'Indian', origin: 'Hyderabad & Malabar', note: 'Saffron dum biryani & copper-pot curries' },
  { name: 'Thai', origin: 'Bangkok', note: 'Tom Yum Goong, Pad Thai & green curry' },
  { name: 'Chinese', origin: 'Canton & Sichuan', note: 'Crystal dim sum & wok-seared XO rice' },
  { name: 'Middle Eastern', origin: 'Beirut & Levant', note: 'Charcoal Adana kebabs & saffron mandi' },
  { name: 'Korean', origin: 'Seoul', note: 'Stone-bowl Wagyu bibimbap & bulgogi' },
  { name: 'Mexican', origin: 'Baja & Oaxaca', note: 'Blue-corn snapper tacos & prime fajitas' },
  { name: 'Short Eats & Bakery', origin: 'Colombo Patisserie', note: 'Artisanal fish rolls, cutlets & croissants' },
  { name: 'Beverages', origin: 'Lounge & Bar', note: 'Smoked saffron elixirs & single-origin coffee' },
];

export const HomePage: React.FC<HomePageProps> = ({
  onSelectCuisine,
  onExploreRecommendations,
}) => {
  const {
    language,
    setLanguage,
    currency,
    setCurrency,
    menuItems,
    navigateTo,
    feedbackList,
    user,
    signInWithGoogle,
    submitFeedback,
    openDishDetail,
    addToCart,
    diningMode,
    setDiningMode,
    tableNumber,
    setTableNumber,
    isAdmin,
    dietaryPrefs,
    setSettingsOpen,
  } = useLuxora();

  const t = TRANSLATIONS[language];

  const [reviewText, setReviewText] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);

  const recommendedIds = useMemo(() => {
    const culinaryCategories = new Set(['food', 'desserts', 'bakery', 'short_eats']);
    return new Set(
      menuItems
        .filter(
          (item) =>
            item.available &&
            culinaryCategories.has(item.category) &&
            matchesDietaryRestrictions(item.dietary, dietaryPrefs) &&
            (item.isChefSpecial || item.isBestSeller || item.popularityScore >= 94)
        )
        .map((dish) => ({
          dish,
          compositeScore: computeRecommendationRank(dish, feedbackList),
        }))
        .sort((a, b) => {
          if (Math.abs(b.compositeScore - a.compositeScore) > 0.01) {
            return b.compositeScore - a.compositeScore;
          }
          return b.dish.popularityScore - a.dish.popularityScore;
        })
        .slice(0, 10)
        .map((entry) => entry.dish.id)
    );
  }, [menuItems, feedbackList, dietaryPrefs]);

  const todaysSpecials = useMemo(() => {
    const matchingSpecials = menuItems.filter(
      (m) => m.isTodaysSpecial && m.available && matchesDietaryRestrictions(m.dietary, dietaryPrefs)
    );
    if (matchingSpecials.length > 0 || dietaryPrefs.length === 0) {
      return matchingSpecials.slice(0, 3);
    }
    return menuItems
      .filter(
        (m) =>
          m.available &&
          m.category === 'food' &&
          matchesDietaryRestrictions(m.dietary, dietaryPrefs)
      )
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, 3);
  }, [menuItems, dietaryPrefs]);

  const popularDishes = useMemo(() => {
    const matchingFood = menuItems.filter(
      (m) =>
        m.available &&
        m.category === 'food' &&
        matchesDietaryRestrictions(m.dietary, dietaryPrefs)
    );
    const deduped = matchingFood.filter((m) => !recommendedIds.has(m.id));
    const pool = deduped.length >= 3 || dietaryPrefs.length === 0 ? deduped : matchingFood;
    return pool
      .slice()
      .sort((a, b) => {
        const bestDiff = Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller));
        if (bestDiff !== 0) return bestDiff;
        return b.popularityScore - a.popularityScore;
      })
      .slice(0, 3);
  }, [menuItems, recommendedIds, dietaryPrefs]);

  const signatureBeverages = useMemo(() => {
    const matching = menuItems.filter(
      (m) =>
        m.category === 'signature_beverages' &&
        m.available &&
        matchesDietaryRestrictions(m.dietary, dietaryPrefs)
    );
    return (
      matching.length > 0 || dietaryPrefs.length === 0
        ? matching
        : menuItems.filter(
            (m) =>
              (m.category === 'hot_drinks' || m.category === 'fresh_juices' || m.category === 'mocktails') &&
              m.available &&
              matchesDietaryRestrictions(m.dietary, dietaryPrefs)
          )
    ).slice(0, 3);
  }, [menuItems, dietaryPrefs]);

  const handleCuisineClick = (cuisine: CuisineType) => {
    onSelectCuisine(cuisine);
    navigateTo('menu');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim() || reviewText.trim().length < 5) return;
    setSubmittingReview(true);
    try {
      await submitFeedback(reviewRating, reviewText.trim(), reviewTitle.trim() || undefined);
      setReviewText('');
      setReviewTitle('');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[84vh] flex items-end pb-14 sm:pb-20 pt-24 overflow-hidden bg-[#101010]">
        <motion.div
          initial={{ scale: 1.05, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          <ResilientImage
            src={IMG_HERO}
            alt="LUXORA Five-Star Dining Salon"
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/60 to-[#101010]/30" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xs tracking-[0.22em] uppercase text-[#D6B779] mb-4">
              {t.signatureIndicator}
            </p>

            <h1
              className="font-display font-semibold text-[#F8F5EF] leading-[1.02] tracking-tight"
              style={{ fontSize: 'clamp(2.6rem, 5.2vw, 4.75rem)', textWrap: 'balance' }}
            >
              LUXORA — {t.tagline}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#F8F5EF]/80 max-w-2xl leading-relaxed">
              {t.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  onSelectCuisine('All');
                  navigateTo('menu');
                }}
                className="min-h-[46px] inline-flex items-center gap-2.5 px-7 py-3 text-sm font-medium rounded-lg bg-[#D6B779] text-[#101010] hover:bg-[#e1c68f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.exploreMenu}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigateTo('reservations')}
                className="min-h-[46px] inline-flex items-center gap-2 px-7 py-3 text-sm font-medium rounded-lg border border-[#F8F5EF]/30 text-[#F8F5EF] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.reserveTable}
              </button>

              <button
                type="button"
                onClick={() => navigateTo('concierge')}
                className="min-h-[46px] inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#D6B779] hover:text-[#F8F5EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Consult AI Concierge →
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Hospitality Preference & Table QR Strip (Placed cleanly below Hero per Top Bar Contract) */}
      <section className="border-b border-black/8 dark:border-white/8 bg-white dark:bg-[#141414]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#D6B779]" />
              <span className="text-[#6B655C] dark:text-[#969086]">Language:</span>
              {(['en', 'si', 'ta'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                    language === code
                      ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] font-medium'
                      : 'text-[#4F4A43] dark:text-[#CFC8BC] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'si' ? 'සිං' : 'தமிழ்'}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline text-black/15 dark:text-white/15">|</span>

            <div className="flex items-center gap-1.5">
              <span className="text-[#6B655C] dark:text-[#969086]">Currency:</span>
              {(['LKR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-2 py-1 font-mono-num rounded transition-colors cursor-pointer ${
                    currency === c
                      ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] font-medium'
                      : 'text-[#4F4A43] dark:text-[#CFC8BC] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-medium transition-colors cursor-pointer ${
                dietaryPrefs.length > 0
                  ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/10 dark:bg-[#D6B779]/15 text-[#9A7B3E] dark:text-[#D6B779]'
                  : 'border-black/12 dark:border-white/12 text-[#4F4A43] dark:text-[#CFC8BC] hover:border-[#9A7B3E] dark:hover:border-[#D6B779]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {dietaryPrefs.length > 0
                  ? `Dietary: ${dietaryPrefs.join(', ')}`
                  : 'Dietary Preferences'}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[#6B655C] dark:text-[#969086]">Service Mode:</span>
              <select
                value={diningMode}
                onChange={(e) => setDiningMode(e.target.value as typeof diningMode)}
                aria-label="Select dining mode"
                className="px-2.5 py-1 rounded bg-[#F8F5EF] dark:bg-[#1D1D1D] border border-black/10 dark:border-white/10 text-xs font-medium"
              >
                <option value="dine_in">Dine-In</option>
                <option value="table_ordering">Table QR Ordering</option>
                <option value="room_service">Suite Room Service</option>
                <option value="takeaway">Express Takeaway</option>
              </select>
              {(diningMode === 'dine_in' || diningMode === 'table_ordering') && (
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Table #"
                  aria-label="Table number"
                  className="w-20 px-2 py-1 rounded bg-[#F8F5EF] dark:bg-[#1D1D1D] border border-black/10 dark:border-white/10 font-mono-num text-xs"
                />
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('orders')}
                  className="text-[#9A7B3E] dark:text-[#D6B779] font-medium hover:underline cursor-pointer"
                >
                  {user.displayName || user.email}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigateTo('admin')}
                    className="px-2.5 py-1 rounded bg-[#9A7B3E]/15 dark:bg-[#D6B779]/20 text-[#9A7B3E] dark:text-[#D6B779] font-medium cursor-pointer"
                  >
                    Admin Suite
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3 py-1 rounded border border-black/15 dark:border-white/15 font-medium hover:border-[#D6B779] transition-colors cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. WELCOME TO LUXORA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            variants={SECTION_HEADER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-3">
              01. Welcome to LUXORA
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold leading-tight" style={{ textWrap: 'balance' }}>
              A Sanctuary of Global Gastronomy &amp; Timeless Hospitality
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
              Perched above the Indian Ocean skyline, LUXORA unites ten world culinary traditions under one roof—from Jaffna lagoon crab and wood-fired Piedmont truffles to Kyoto omakase and dry-aged Miyazaki Wagyu.
            </p>
            <motion.div
              variants={createStaggerContainer(0.09, 0.1)}
              initial="hidden"
              whileInView="visible"
              viewport={GRID_VIEWPORT}
              className="mt-8 pt-6 border-t border-black/10 dark:border-white/10 grid grid-cols-3 gap-6"
            >
              <motion.div variants={GRID_ITEM_VARIANTS}>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#9A7B3E] dark:text-[#D6B779]">10</p>
                <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-1">Global Kitchens</p>
              </motion.div>
              <motion.div variants={GRID_ITEM_VARIANTS}>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#9A7B3E] dark:text-[#D6B779]">75+</p>
                <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-1">Curated Selections</p>
              </motion.div>
              <motion.div variants={GRID_ITEM_VARIANTS}>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#9A7B3E] dark:text-[#D6B779]">24h</p>
                <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-1">Suite Service</p>
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            variants={SHOWCASE_MEDIA_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="lg:col-span-6"
          >
            <div className="h-full min-h-[340px] rounded-xl overflow-hidden border border-black/10 dark:border-white/10">
              <ResilientImage
                src={IMG_SHOWCASE_CEYLON_PLATTER}
                alt="Signature Sri Lankan Lagoon Crab & Prawns at LUXORA"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. DISCOVER OUR CUISINES */}
      <section className="border-y border-black/8 dark:border-white/8 bg-[#F2EDE3] dark:bg-[#141414] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={SECTION_HEADER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
          >
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
                02. Discover Our Cuisines
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold">
                Ten Culinary Houses, One Table
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectCuisine('All');
                navigateTo('menu');
              }}
              className="text-sm font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline whitespace-nowrap cursor-pointer"
            >
              Browse Complete Menu →
            </button>
          </motion.div>

          <motion.div
            variants={createStaggerContainer(0.05, 0.04)}
            initial="hidden"
            whileInView="visible"
            viewport={GRID_VIEWPORT}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {CUISINE_SHOWCASE.map((item) => (
              <motion.div key={item.name} variants={GRID_ITEM_VARIANTS} className="flex">
                <button
                  type="button"
                  onClick={() => handleCuisineClick(item.name)}
                  className="group w-full text-left bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 rounded-xl p-5 hover:border-[#9A7B3E] dark:hover:border-[#D6B779] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#6B655C] dark:text-[#969086] mb-2">
                    <span>{item.origin}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#9A7B3E] dark:text-[#D6B779]" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#171717] dark:text-[#F8F5EF]">
                    {item.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4F4A43] dark:text-[#A9A295]">
                    {item.note}
                  </p>
                </button>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 4. CHEF'S RECOMMENDATIONS (DYNAMICALLY HIGHEST-RATED) */}
      <ChefsRecommendationsSection
        onExploreRecommendations={() => {
          if (onExploreRecommendations) {
            onExploreRecommendations();
          } else {
            onSelectCuisine('All');
            navigateTo('menu');
          }
        }}
      />

      {/* 5. TODAY'S SPECIAL */}
      <section className="bg-[#101010] text-[#F8F5EF] py-20 border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <motion.div
                variants={SECTION_HEADER_VARIANTS}
                initial="hidden"
                whileInView="visible"
                viewport={SECTION_VIEWPORT}
              >
                <p className="text-xs tracking-[0.2em] uppercase text-[#D6B779] mb-3">
                  04. Today&apos;s Special
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold leading-tight" style={{ textWrap: 'balance' }}>
                  Evening Tasting Highlights
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#CFC8BC]">
                  Prepared in limited evening quantities using line-caught seafood, dry-aged Wagyu, and freshly shaved black truffles.
                </p>
              </motion.div>

              {todaysSpecials.length === 0 ? (
                <div className="mt-8 p-5 rounded-xl bg-[#171717] border border-white/10 text-xs text-[#CFC8BC] flex items-center justify-between gap-4">
                  <span>No evening specials match all selected dietary restrictions.</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="font-medium text-[#D6B779] hover:underline shrink-0 cursor-pointer"
                  >
                    Adjust Settings
                  </button>
                </div>
              ) : (
                <motion.div
                  key={`specials-${dietaryPrefs.join('|') || 'all'}`}
                  variants={createStaggerContainer(0.095, 0.06)}
                  initial="hidden"
                  whileInView="visible"
                  viewport={GRID_VIEWPORT}
                  className="mt-8 space-y-4"
                >
                  {todaysSpecials.map((sp) => (
                    <motion.div
                      key={sp.id}
                      variants={LIST_ROW_VARIANTS}
                    >
                      <div className="p-4 rounded-xl bg-[#171717] border border-white/10 hover:border-[#D6B779]/40 transition-colors flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs text-[#D6B779]">{sp.cuisine} · {sp.prepTimeMinutes} min</p>
                          <button
                            type="button"
                            onClick={() => openDishDetail(sp)}
                            className="font-display text-xl font-semibold text-left hover:text-[#D6B779] transition-colors truncate block max-w-full cursor-pointer"
                          >
                            {sp.name}
                          </button>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono-num text-sm text-[#F8F5EF]">
                            {formatPrice(sp.priceLkr, currency, language)}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(sp)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#D6B779] text-[#101010] hover:opacity-90 cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </div>

            <motion.div
              variants={SHOWCASE_MEDIA_VARIANTS}
              initial="hidden"
              whileInView="visible"
              viewport={SECTION_VIEWPORT}
              className="lg:col-span-7"
            >
              <div className="h-full min-h-[360px] rounded-xl overflow-hidden border border-white/10">
                <ResilientImage
                  src={IMG_SHOWCASE_STEAK}
                  alt="A5 Miyazaki Wagyu Tenderloin with Black Truffle Jus"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 6. POPULAR DISHES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div
          variants={SECTION_HEADER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
              05. Popular Dishes
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold">
              Most Requested by Our Guests
            </h2>
          </div>
          {dietaryPrefs.length > 0 && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="text-xs font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline self-start sm:self-auto cursor-pointer"
            >
              Filtered for {dietaryPrefs.join(' · ')} · Edit Settings
            </button>
          )}
        </motion.div>

        {popularDishes.length === 0 ? (
          <div className="p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 text-center">
            <p className="font-display text-2xl font-semibold mb-1.5">
              No Popular Dishes Match All Selected Restrictions
            </p>
            <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-4">
              Update your Dietary Preferences in User Settings to restore matching plates.
            </p>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
            >
              Open User Settings
            </button>
          </div>
        ) : (
          <motion.div
            key={`popular-${dietaryPrefs.join('|') || 'all'}`}
            variants={createStaggerContainer(0.11, 0.05)}
            initial="hidden"
            whileInView="visible"
            viewport={GRID_VIEWPORT}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {popularDishes.map((dish, idx) => (
              <DishCard key={dish.id} dish={dish} index={idx} orchestrated />
            ))}
          </motion.div>
        )}
      </section>

      {/* 7. PREMIUM BEVERAGE COLLECTION */}
      <section className="border-y border-black/8 dark:border-white/8 bg-[#F2EDE3] dark:bg-[#141414] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              variants={SHOWCASE_MEDIA_VARIANTS}
              initial="hidden"
              whileInView="visible"
              viewport={SECTION_VIEWPORT}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[340px] rounded-xl overflow-hidden border border-black/10 dark:border-white/10">
                <ResilientImage
                  src={IMG_SHOWCASE_BEVERAGE}
                  alt="LUXORA Smoked Saffron and Gold Elixir"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <motion.div
                variants={SECTION_HEADER_VARIANTS}
                initial="hidden"
                whileInView="visible"
                viewport={SECTION_VIEWPORT}
              >
                <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
                  06. Premium Beverage Collection
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold">
                  Botanical Elixirs &amp; Reserve Coffee
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
                  From single-estate Nuwara Eliya silver tips tea and 18-hour Kyoto cold brew to smoked saffron signature mocktails.
                </p>
              </motion.div>

              {signatureBeverages.length === 0 ? (
                <div className="mt-6 p-4 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 text-xs text-[#6B655C] dark:text-[#969086] flex items-center justify-between gap-4">
                  <span>No beverages match all selected dietary restrictions.</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline shrink-0 cursor-pointer"
                  >
                    Adjust Settings
                  </button>
                </div>
              ) : (
                <motion.div
                  key={`beverages-${dietaryPrefs.join('|') || 'all'}`}
                  variants={createStaggerContainer(0.095, 0.06)}
                  initial="hidden"
                  whileInView="visible"
                  viewport={GRID_VIEWPORT}
                  className="mt-6 space-y-3"
                >
                  {signatureBeverages.map((bev) => (
                    <motion.div key={bev.id} variants={LIST_ROW_VARIANTS}>
                      <div className="p-4 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 hover:border-[#9A7B3E]/40 dark:hover:border-[#D6B779]/40 transition-colors flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openDishDetail(bev)}
                            className="font-display text-xl font-semibold hover:text-[#9A7B3E] dark:hover:text-[#D6B779] text-left truncate block max-w-full cursor-pointer"
                          >
                            {bev.name}
                          </button>
                          <p className="text-xs text-[#6B655C] dark:text-[#969086] line-clamp-1">{bev.description}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono-num text-sm font-medium">
                            {formatPrice(bev.priceLkr, currency, language)}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(bev)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
                          >
                            Order
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 8. EXCLUSIVE DINING EXPERIENCES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div
          variants={SECTION_HEADER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
        >
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
              07. Exclusive Dining Experiences
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold">
              Bespoke Salons &amp; Private Tables
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('reservations')}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] whitespace-nowrap cursor-pointer"
          >
            Request Private Dining
          </button>
        </motion.div>

        <motion.div
          variants={createStaggerContainer(0.1, 0.05)}
          initial="hidden"
          whileInView="visible"
          viewport={GRID_VIEWPORT}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {[
            {
              title: "The Chef's Atelier Table",
              capacity: 'Up to 8 Guests',
              detail: 'Seven-course live tasting menu plated directly beside our executive kitchen brigade.',
            },
            {
              title: 'Skyline Candlelit Terrace',
              capacity: '2 – 6 Guests',
              detail: 'Open-air ocean-view tables with dedicated sommelier service at golden hour.',
            },
            {
              title: '24-Hour Suite Dining',
              capacity: 'In-Room Service',
              detail: 'White-linen trolley service delivered directly to your residence or hotel suite.',
            },
          ].map((exp) => (
            <motion.div key={exp.title} variants={GRID_ITEM_VARIANTS} className="flex">
              <div className="w-full p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 hover:border-[#9A7B3E]/40 dark:hover:border-[#D6B779]/40 transition-colors flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#9A7B3E] dark:text-[#D6B779] mb-2">{exp.capacity}</p>
                  <h3 className="font-display text-2xl font-semibold">{exp.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
                    {exp.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('reservations')}
                  className="mt-6 text-left text-xs font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
                >
                  Reserve this experience →
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* 9. CUSTOMER TESTIMONIALS */}
      <section className="border-t border-black/8 dark:border-white/8 bg-[#F2EDE3] dark:bg-[#141414] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={SECTION_HEADER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="mb-10"
          >
            <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
              08. Guest Reflections
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold">
              Words From Our Tables
            </h2>
          </motion.div>

          <motion.div
            variants={createStaggerContainer(0.1, 0.05)}
            initial="hidden"
            whileInView="visible"
            viewport={GRID_VIEWPORT}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {feedbackList.slice(0, 3).map((fb) => (
              <motion.blockquote
                key={fb.id}
                variants={GRID_ITEM_VARIANTS}
                className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#9A7B3E] dark:text-[#D6B779] mb-3">
                    {Array.from({ length: fb.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-[#171717] dark:text-[#F8F5EF]/90">
                    &ldquo;{fb.comment}&rdquo;
                  </p>
                </div>
                <footer className="mt-6 pt-4 border-t border-black/8 dark:border-white/8">
                  <p className="text-sm font-semibold">{fb.authorName}</p>
                  {fb.authorTitle && (
                    <p className="text-xs text-[#6B655C] dark:text-[#969086]">{fb.authorTitle}</p>
                  )}
                </footer>
              </motion.blockquote>
            ))}
          </motion.div>

          {/* Verified Guest Feedback Form */}
          <div className="mt-10 p-6 sm:p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold">Share Your Dining Impression</h3>
                <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                  Verified guests may submit feedback directly to our hospitality team.
                </p>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] whitespace-nowrap cursor-pointer"
                >
                  Sign In to Leave Review
                </button>
              )}
            </div>

            {user && (
              <form onSubmit={handleReviewSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Rating</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                  >
                    <option value={5}>5 Stars — Extraordinary</option>
                    <option value={4}>4 Stars — Refined</option>
                    <option value={3}>3 Stars — Satisfactory</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Role / Title (Optional)</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="e.g. Suite 1204 Guest"
                    className="w-full px-3 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs text-[#6B655C] dark:text-[#969086] mb-1">Your Impression</label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={400}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Describe a dish, pairing, or service moment..."
                    className="w-full px-3 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                  />
                </div>
                <div className="md:col-span-2 flex items-end">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full min-h-[42px] px-4 py-2.5 text-sm font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] disabled:opacity-50 cursor-pointer"
                  >
                    {submittingReview ? 'Saving...' : 'Submit'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 10. HOTEL INFORMATION & FOOTER */}
      <footer className="bg-[#101010] text-[#F8F5EF] pt-16 pb-24 md:pb-14 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            <div className="md:col-span-5">
              <p className="font-display text-3xl tracking-[0.2em] font-semibold">LUXORA</p>
              <p className="mt-3 text-sm text-[#CFC8BC] max-w-sm leading-relaxed">
                Five-Star Luxury Hotel Dining · Colombo Waterfront. An Extraordinary Taste of Luxury.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm text-[#CFC8BC]">
              <p className="text-xs uppercase tracking-widest text-[#D6B779] mb-3">Hotel Information</p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D6B779] shrink-0" />
                <span>Level 28, Galle Face Oceanfront Tower, Colombo 03</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#D6B779] shrink-0" />
                <span>Breakfast 06:30 · Lunch 12:00 · Dinner 18:30 – 23:30</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#D6B779] shrink-0" />
                <span className="font-mono-num">+94 11 288 9000 · concierge@luxora.lk</span>
              </p>
              <p className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#D6B779] shrink-0" />
                <span>Smart Elegant Attire · Halal Certified Kitchen</span>
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm">
              <p className="text-xs uppercase tracking-widest text-[#D6B779] mb-3">Navigation</p>
              <button type="button" onClick={() => navigateTo('menu')} className="block text-[#CFC8BC] hover:text-white cursor-pointer">
                International Menu
              </button>
              <button type="button" onClick={() => navigateTo('concierge')} className="block text-[#CFC8BC] hover:text-white cursor-pointer">
                AI Culinary Concierge
              </button>
              <button type="button" onClick={() => navigateTo('reservations')} className="block text-[#CFC8BC] hover:text-white cursor-pointer">
                Table Reservations
              </button>
              <button type="button" onClick={() => navigateTo('orders')} className="block text-[#CFC8BC] hover:text-white cursor-pointer">
                Order Tracking
              </button>
              {isAdmin && (
                <button type="button" onClick={() => navigateTo('admin')} className="block text-[#D6B779] hover:underline cursor-pointer">
                  Management Console
                </button>
              )}
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#969086]">
            <p>© {new Date().getFullYear()} LUXORA Luxury Dining. All rights reserved.</p>
            <p>Instagram · Culinary Journal · Private Events</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
