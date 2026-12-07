import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Flame, Heart, Minus, Plus, RefreshCw, Sparkles, Wine, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { resolveDishVisual } from '../data/dishImageRegistry.ts';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import { computeDishNutrition } from '../data/nutritionCalculator.ts';
import { LUXORA_EASE } from '../lib/luxoraMotion.ts';
import type { SommelierPairingResponse } from '../types/luxora.ts';
import { EditorialPlateVisual } from './EditorialPlateVisual.tsx';
import { ResilientImage } from './ResilientImage.tsx';

export const DishDetailModal: React.FC = () => {
  const {
    selectedDish,
    closeDishDetail,
    openDishDetail,
    menuItems,
    language,
    currency,
    dietaryPrefs,
    favorites,
    toggleFavorite,
    addToCart,
  } = useLuxora();

  const [qty, setQty] = useState(1);
  const [customization, setCustomization] = useState('Standard Chef Preparation');
  const [notes, setNotes] = useState('');

  const [sommelierLoading, setSommelierLoading] = useState(false);
  const [sommelierError, setSommelierError] = useState<string | null>(null);
  const [sommelierResult, setSommelierResult] = useState<SommelierPairingResponse | null>(null);

  const pairingCacheRef = useRef<Map<string, SommelierPairingResponse>>(new Map());
  const abortControllerRef = useRef<AbortController | null>(null);

  const t = TRANSLATIONS[language];

  const cacheKey = useMemo(() => {
    if (!selectedDish) return '';
    return `${selectedDish.id}:${language}:${dietaryPrefs.join('|')}`;
  }, [selectedDish, language, dietaryPrefs]);

  useEffect(() => {
    if (!selectedDish) {
      abortControllerRef.current?.abort();
      setSommelierLoading(false);
      setSommelierError(null);
      setSommelierResult(null);
      return;
    }

    setQty(1);
    setCustomization('Standard Chef Preparation');
    setNotes('');
    setSommelierError(null);
    setSommelierLoading(false);
    setSommelierResult(pairingCacheRef.current.get(cacheKey) || null);
  }, [selectedDish, cacheKey]);

  useEffect(() => {
    if (!selectedDish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDishDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDish, closeDishDetail]);

  const pairingDish = useMemo(() => {
    if (!selectedDish?.pairingSuggestionId) return null;
    return menuItems.find((m) => m.id === selectedDish.pairingSuggestionId) || null;
  }, [selectedDish, menuItems]);

  const visual = useMemo(
    () => (selectedDish ? resolveDishVisual(selectedDish) : null),
    [selectedDish]
  );

  const zeroProofMenuDish = useMemo(() => {
    const id = sommelierResult?.zeroProofAlternative?.dishId;
    if (!id) return null;
    return menuItems.find((m) => m.id === id) || null;
  }, [sommelierResult, menuItems]);

  const nutrition = useMemo(() => {
    if (!selectedDish) return null;
    const stats = computeDishNutrition(selectedDish);
    const pCal = stats.proteinGrams * 4;
    const cCal = stats.carbsGrams * 4;
    const fCal = stats.fatGrams * 9;
    const macroCalTotal = pCal + cCal + fCal;
    return {
      ...stats,
      proteinPct: macroCalTotal > 0 ? Math.round((pCal / macroCalTotal) * 100) : 0,
      carbsPct: macroCalTotal > 0 ? Math.round((cCal / macroCalTotal) * 100) : 0,
      fatPct: macroCalTotal > 0 ? Math.max(0, 100 - Math.round((pCal / macroCalTotal) * 100) - Math.round((cCal / macroCalTotal) * 100)) : 0,
      hasMacroEnergy: macroCalTotal > 0,
    };
  }, [selectedDish]);

  const fetchSommelierSuggestion = async (variationHint = false) => {
    if (!selectedDish) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setSommelierLoading(true);
    setSommelierError(null);

    try {
      const res = await fetch('/api/concierge/sommelier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          dishId: selectedDish.id,
          dish: {
            id: selectedDish.id,
            name: selectedDish.name,
            cuisine: selectedDish.cuisine,
            category: selectedDish.category,
            description: selectedDish.description,
            ingredients: selectedDish.ingredients,
            spiceLevel: selectedDish.spiceLevel,
            dietary: selectedDish.dietary,
          },
          language,
          dietaryPreferences: dietaryPrefs,
          variationHint,
        }),
      });

      const data = (await res.json()) as SommelierPairingResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to consult the Head Sommelier right now.');
      }

      pairingCacheRef.current.set(cacheKey, data);
      setSommelierResult(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setSommelierError(
        err instanceof Error ? err.message : 'Unable to consult the Head Sommelier right now.'
      );
    } finally {
      if (!controller.signal.aborted) {
        setSommelierLoading(false);
      }
    }
  };

  const handleAdd = () => {
    if (!selectedDish) return;
    addToCart(selectedDish, qty, customization, notes.trim() || undefined);
    setQty(1);
    setNotes('');
    closeDishDetail();
  };

  return (
    <AnimatePresence>
      {selectedDish && visual && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70 backdrop-blur-sm"
          onClick={closeDishDetail}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: LUXORA_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F8F5EF] dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] border border-black/10 dark:border-white/10"
          >
            <button
              type="button"
              onClick={closeDishDetail}
              aria-label="Close dish details"
              className="absolute top-4 right-4 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="relative min-h-[280px] lg:h-full bg-[#1C1B18] overflow-hidden">
                {visual.kind === 'photo' ? (
                  <>
                    <ResilientImage
                      src={visual.src}
                      alt={visual.alt}
                      objectPosition={visual.objectPosition}
                      priority
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                  </>
                ) : (
                  <EditorialPlateVisual
                    dishName={selectedDish.name}
                    cuisine={selectedDish.cuisine}
                    spec={visual.spec}
                    className="min-h-[280px] lg:min-h-[440px]"
                  />
                )}
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-xs text-[#F8F5EF]/95">
                  <span className="px-2.5 py-1 rounded bg-black/45 backdrop-blur-sm">
                    {selectedDish.cuisine} · {selectedDish.available ? 'Available Today' : 'Unavailable'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedDish.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 backdrop-blur-md text-white hover:bg-black/75 transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favorites.includes(selectedDish.id) ? 'fill-[#D6B779] text-[#D6B779]' : ''
                      }`}
                    />
                    <span>{favorites.includes(selectedDish.id) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#9A7B3E] dark:text-[#D6B779] mb-2">
                    <span>{selectedDish.cuisine}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {selectedDish.prepTimeMinutes} mins
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <Flame className="w-3.5 h-3.5" /> {selectedDish.spiceLevel}
                    </span>
                  </div>

                  <h2 id="dish-modal-title" className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                    {selectedDish.name}
                  </h2>

                  <p className="font-mono-num text-xl font-medium text-[#9A7B3E] dark:text-[#D6B779] mt-2">
                    {formatPrice(selectedDish.priceLkr, currency, language)}
                  </p>

                  <p className="mt-4 text-sm leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
                    {selectedDish.description}
                  </p>

                  <div className="mt-6 space-y-4 border-t border-black/10 dark:border-white/10 pt-5 text-sm">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-1">
                        Key Ingredients
                      </h4>
                      <p className="text-[#171717] dark:text-[#F8F5EF]/90">
                        {selectedDish.ingredients.join(' · ')}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-1">
                          Dietary Profile
                        </h4>
                        <p className="text-[#171717] dark:text-[#F8F5EF]/90">
                          {selectedDish.dietary.length > 0 ? selectedDish.dietary.join(', ') : 'Chef Traditional'}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-1">
                          Allergen Notice
                        </h4>
                        <p className="text-[#171717] dark:text-[#F8F5EF]/90">
                          {selectedDish.allergens.length > 0 ? selectedDish.allergens.join(', ') : 'None declared'}
                        </p>
                      </div>
                    </div>

                    {nutrition && (
                      <div className="pt-4 border-t border-black/10 dark:border-white/10">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                            Nutrition Facts{' '}
                            <span className="normal-case font-normal">· {nutrition.servingLabel}</span>
                          </h4>
                          <span className="font-mono-num text-sm font-semibold text-[#171717] dark:text-[#F8F5EF] whitespace-nowrap">
                            {nutrition.calories} kcal
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-4 gap-3">
                          <div>
                            <p className="text-[11px] text-[#6B655C] dark:text-[#969086]">Protein</p>
                            <p className="font-mono-num text-base font-semibold text-[#171717] dark:text-[#F8F5EF]">
                              {nutrition.proteinGrams}g
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B655C] dark:text-[#969086]">Carbs</p>
                            <p className="font-mono-num text-base font-semibold text-[#171717] dark:text-[#F8F5EF]">
                              {nutrition.carbsGrams}g
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B655C] dark:text-[#969086]">Fat</p>
                            <p className="font-mono-num text-base font-semibold text-[#171717] dark:text-[#F8F5EF]">
                              {nutrition.fatGrams}g
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B655C] dark:text-[#969086]">Fiber</p>
                            <p className="font-mono-num text-base font-semibold text-[#171717] dark:text-[#F8F5EF]">
                              {nutrition.fiberGrams}g
                            </p>
                          </div>
                        </div>

                        {nutrition.hasMacroEnergy && (
                          <div className="mt-2.5 space-y-1.5">
                            <div
                              aria-label={`Caloric macro split: ${nutrition.proteinPct}% protein, ${nutrition.carbsPct}% carbohydrates, ${nutrition.fatPct}% fat`}
                              className="h-1.5 w-full rounded-full overflow-hidden bg-black/6 dark:bg-white/6 flex gap-[1px]"
                            >
                              {nutrition.proteinPct > 0 && (
                                <div
                                  className="h-full bg-[#9A7B3E] dark:bg-[#D6B779]"
                                  style={{ width: `${nutrition.proteinPct}%` }}
                                />
                              )}
                              {nutrition.carbsPct > 0 && (
                                <div
                                  className="h-full bg-[#8A8277] dark:bg-[#969086]"
                                  style={{ width: `${nutrition.carbsPct}%` }}
                                />
                              )}
                              {nutrition.fatPct > 0 && (
                                <div
                                  className="h-full bg-[#3B362F] dark:bg-[#5E584F]"
                                  style={{ width: `${nutrition.fatPct}%` }}
                                />
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655C] dark:text-[#969086]">
                              <span className="font-mono-num">
                                Energy split: {nutrition.proteinPct}% P · {nutrition.carbsPct}% C · {nutrition.fatPct}% F
                              </span>
                              {qty > 1 && (
                                <span className="font-mono-num text-[#9A7B3E] dark:text-[#D6B779] font-medium">
                                  {qty}× order: {(nutrition.calories * qty).toLocaleString()} kcal
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* AI Sommelier Suggestion Section */}
                  <section
                    aria-label="Sommelier Wine Pairing Suggestion"
                    className="mt-5 p-4 rounded-xl bg-white dark:bg-[#141414] border border-[#9A7B3E]/25 dark:border-[#D6B779]/25 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#D6B779] flex items-center gap-1.5">
                          <Wine className="w-3.5 h-3.5 shrink-0" />
                          <span>Sommelier Suggestion</span>
                        </p>
                        <p className="text-[11px] text-[#6B655C] dark:text-[#969086] mt-0.5">
                          Wine pairing tailored to {selectedDish.cuisine} aromatics &amp; {selectedDish.spiceLevel} spice profile
                        </p>
                      </div>

                      {sommelierResult && !sommelierLoading && (
                        <button
                          type="button"
                          onClick={() => fetchSommelierSuggestion(true)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Another Bottle</span>
                        </button>
                      )}
                    </div>

                    {!sommelierResult && !sommelierLoading && !sommelierError && (
                      <button
                        type="button"
                        onClick={() => fetchSommelierSuggestion(false)}
                        className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#9A7B3E]/45 dark:border-[#D6B779]/45 text-[#9A7B3E] dark:text-[#D6B779] hover:bg-[#9A7B3E]/10 dark:hover:bg-[#D6B779]/12 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Suggest Wine Pairing via AI Sommelier</span>
                      </button>
                    )}

                    {sommelierLoading && (
                      <div className="space-y-2 py-1 animate-pulse">
                        <div className="h-4 w-2/3 rounded bg-black/10 dark:bg-white/10" />
                        <div className="h-3 w-full rounded bg-black/8 dark:bg-white/8" />
                        <div className="h-3 w-4/5 rounded bg-black/8 dark:bg-white/8" />
                      </div>
                    )}

                    {sommelierError && !sommelierLoading && (
                      <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
                        <span>{sommelierError}</span>
                        <button
                          type="button"
                          onClick={() => fetchSommelierSuggestion(false)}
                          className="font-semibold underline shrink-0 cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {sommelierResult && !sommelierLoading && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: LUXORA_EASE }}
                        className="space-y-2.5 pt-1"
                      >
                        <div>
                          <h4 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F8F5EF] leading-snug">
                            {sommelierResult.wineName}
                          </h4>
                          <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#D6B779]">
                            {sommelierResult.varietalAndRegion}
                          </p>
                        </div>

                        <p className="text-xs leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
                          {sommelierResult.flavorProfileMatch}
                        </p>

                        <div className="text-[11px] text-[#6B655C] dark:text-[#969086] space-y-1">
                          {sommelierResult.tastingNotes.length > 0 && (
                            <p>
                              <span className="font-medium text-[#171717] dark:text-[#F8F5EF]/85">Palate:</span>{' '}
                              {sommelierResult.tastingNotes.join(' · ')}
                            </p>
                          )}
                          <p>
                            <span className="font-medium text-[#171717] dark:text-[#F8F5EF]/85">Service:</span>{' '}
                            {sommelierResult.servingTemperature}
                          </p>
                        </div>

                        {sommelierResult.zeroProofAlternative && (
                          <div className="pt-2.5 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[11px] uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                                Zero-Proof Cellar Alternative
                              </p>
                              <p className="text-xs font-semibold truncate text-[#171717] dark:text-[#F8F5EF]">
                                {sommelierResult.zeroProofAlternative.name}
                              </p>
                              <p className="text-[11px] text-[#6B655C] dark:text-[#A9A295] line-clamp-2">
                                {sommelierResult.zeroProofAlternative.note}
                              </p>
                            </div>
                            {zeroProofMenuDish && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openDishDetail(zeroProofMenuDish)}
                                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-black/15 dark:border-white/15 hover:border-[#D6B779] whitespace-nowrap cursor-pointer"
                                >
                                  Inspect
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addToCart(zeroProofMenuDish, 1)}
                                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] whitespace-nowrap cursor-pointer"
                                >
                                  Add
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </section>

                  {pairingDish && (
                    <div className="mt-4 p-4 rounded-xl bg-black/4 dark:bg-white/4 border border-black/8 dark:border-white/8 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-[#9A7B3E] dark:text-[#D6B779] flex items-center gap-1.5 mb-0.5">
                          <Wine className="w-3.5 h-3.5" /> Chef&apos;s House Beverage Pairing
                        </p>
                        <p className="text-sm font-medium truncate">{pairingDish.name}</p>
                        <p className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086]">
                          {formatPrice(pairingDish.priceLkr, currency, language)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openDishDetail(pairingDish)}
                          className="px-3 py-2 text-xs font-medium rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => addToCart(pairingDish, 1)}
                          className="px-3 py-2 text-xs font-medium rounded-lg bg-[#9A7B3E] dark:bg-[#D6B779] text-white dark:text-[#101010] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                        >
                          Add Pairing
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">
                        Preparation Preference
                      </label>
                      <select
                        value={customization}
                        onChange={(e) => setCustomization(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12 focus:outline-none focus:border-[#D6B779]"
                      >
                        <option value="Standard Chef Preparation">Standard Chef Preparation</option>
                        <option value="Mild Spice Adjustment">Mild Spice Adjustment</option>
                        <option value="Extra Spicy / Fiery">Extra Spicy / Fiery</option>
                        <option value="No Garlic / Onion if possible">No Garlic / Onion (where adaptable)</option>
                        <option value="Serve Sauces on the Side">Serve Sauces on the Side</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">
                        Special Culinary Notes
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Allergy note, celebration message, or temperature..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12 focus:outline-none focus:border-[#D6B779]"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center border border-black/15 dark:border-white/15 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono-num w-8 text-center text-sm font-medium">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(25, q + 1))}
                      aria-label="Increase quantity"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedDish.available}
                    onClick={handleAdd}
                    className="flex-1 min-h-[44px] px-6 py-3 text-sm font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
                  >
                    {t.addToCart} · {formatPrice(selectedDish.priceLkr * qty, currency, language)}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
