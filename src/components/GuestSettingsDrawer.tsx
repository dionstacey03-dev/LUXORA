import React, { useEffect, useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  Crown,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLuxora } from '../context/LuxoraContext.tsx';
import {
  DIETARY_OPTIONS,
  matchesDietaryRestrictions,
} from '../data/dietaryOptions.ts';
import { TRANSLATIONS } from '../data/i18n.ts';
import { computeLuxoraRewards, REWARD_TIERS } from '../data/rewardsEngine.ts';
import { LUXORA_EASE } from '../lib/luxoraMotion.ts';
import type { CurrencyCode, LanguageCode } from '../types/luxora.ts';

export const GuestSettingsDrawer: React.FC = () => {
  const {
    settingsOpen,
    setSettingsOpen,
    dietaryPrefs,
    toggleDietaryPref,
    clearDietaryPrefs,
    menuItems,
    theme,
    toggleTheme,
    language,
    setLanguage,
    currency,
    setCurrency,
    hapticsEnabled,
    setHapticsEnabled,
    user,
    orders,
    reservations,
    signInWithGoogle,
    logout,
    navigateTo,
    activeView,
  } = useLuxora();

  const t = TRANSLATIONS[language];

  const rewards = useMemo(
    () => computeLuxoraRewards(orders, reservations, user?.uid),
    [orders, reservations, user?.uid]
  );

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  const availableMenu = useMemo(
    () => menuItems.filter((item) => item.available),
    [menuItems]
  );

  const matchingCount = useMemo(
    () =>
      availableMenu.filter((item) =>
        matchesDietaryRestrictions(item.dietary, dietaryPrefs)
      ).length,
    [availableMenu, dietaryPrefs]
  );

  const perTagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const opt of DIETARY_OPTIONS) {
      counts.set(
        opt.tag,
        availableMenu.filter((item) => item.dietary.includes(opt.tag)).length
      );
    }
    return counts;
  }, [availableMenu]);

  return (
    <AnimatePresence>
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end"
          onClick={() => setSettingsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-settings-title"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: LUXORA_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#F8F5EF] dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] border-l border-black/10 dark:border-white/10 flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-4">
              <div>
                <h2 id="guest-settings-title" className="font-display text-2xl font-semibold">
                  User Settings
                </h2>
                <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                  Dietary filters, language &amp; dining preferences
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close user settings"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Settings Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
              {/* 1. LUXORA REWARDS */}
              <section aria-labelledby="luxora-rewards-heading">
                <div className="p-5 rounded-2xl border border-[#9A7B3E]/35 dark:border-[#D6B779]/35 bg-gradient-to-br from-[#FBF7EE] via-white to-[#F4ECDC] dark:from-[#1E1A13] dark:via-[#141310] dark:to-[#1B170F] space-y-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#D6B779]">
                        Luxora Rewards
                      </p>
                      <h3
                        id="luxora-rewards-heading"
                        className="font-display text-2xl font-semibold text-[#171717] dark:text-[#F8F5EF] mt-0.5 flex items-center gap-2"
                      >
                        {rewards.currentTier.id === 'platinum' ? (
                          <Crown className="w-5 h-5 text-[#9A7B3E] dark:text-[#D6B779]" />
                        ) : (
                          <Award className="w-5 h-5 text-[#9A7B3E] dark:text-[#D6B779]" />
                        )}
                        <span>{rewards.currentTier.name}</span>
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-2xl font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
                        {rewards.points.toLocaleString()}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                        Points
                      </p>
                    </div>
                  </div>

                  {/* Dining Frequency Metrics */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-white/75 dark:bg-[#101010]/75 border border-black/8 dark:border-white/8">
                      <p className="text-[10px] uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                        Dining Frequency
                      </p>
                      <p className="font-mono-num text-sm font-semibold mt-0.5 text-[#171717] dark:text-[#F8F5EF]">
                        {rewards.lifetimeVisits}{' '}
                        {rewards.lifetimeVisits === 1 ? 'visit' : 'visits'}
                      </p>
                      <p className="text-[11px] text-[#6B655C] dark:text-[#969086] mt-0.5">
                        {rewards.monthlyVisits} in last 30 days
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/75 dark:bg-[#101010]/75 border border-black/8 dark:border-white/8">
                      <p className="text-[10px] uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                        Patronage Cadence
                      </p>
                      <p className="text-sm font-semibold mt-0.5 text-[#171717] dark:text-[#F8F5EF] truncate">
                        {rewards.frequencyLabel}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086] mt-0.5">
                        {rewards.completedOrdersCount + rewards.activeOrdersCount} orders ·{' '}
                        {rewards.reservationsCount} tables
                      </p>
                    </div>
                  </div>

                  {/* Gold / Platinum Tier Progress Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#171717] dark:text-[#F8F5EF]">
                        {rewards.nextTier
                          ? `Path to ${rewards.nextTier.name}`
                          : 'Highest Tier Unlocked'}
                      </span>
                      <span className="font-mono-num font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
                        {rewards.nextTier
                          ? `${rewards.pointsToNextTier.toLocaleString()} pts to go`
                          : '100%'}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={rewards.progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={
                        rewards.nextTier
                          ? `Progress toward ${rewards.nextTier.name}: ${rewards.progressPercent}%`
                          : 'Platinum tier unlocked'
                      }
                      className="h-2.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden"
                    >
                      <motion.div
                        className="h-full w-full rounded-full bg-gradient-to-r from-[#9A7B3E] via-[#C8A45D] to-[#D6B779] origin-left"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.02, rewards.progressPercent / 100) }}
                        transition={{ duration: 0.65, ease: LUXORA_EASE }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#6B655C] dark:text-[#969086]">
                      <span>{REWARD_TIERS[0].minPoints} Member</span>
                      <span
                        className={
                          rewards.points >= REWARD_TIERS[1].minPoints
                            ? 'text-[#9A7B3E] dark:text-[#D6B779] font-semibold'
                            : ''
                        }
                      >
                        {REWARD_TIERS[1].minPoints.toLocaleString()} Gold
                      </span>
                      <span
                        className={
                          rewards.points >= REWARD_TIERS[2].minPoints
                            ? 'text-[#9A7B3E] dark:text-[#D6B779] font-semibold'
                            : ''
                        }
                      >
                        {REWARD_TIERS[2].minPoints.toLocaleString()} Platinum
                      </span>
                    </div>
                  </div>

                  {/* Active Benefits */}
                  <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-1.5">
                    {rewards.currentTier.benefits.map((benefit) => (
                      <p
                        key={benefit}
                        className="text-xs text-[#4F4A43] dark:text-[#CFC8BC] flex items-start gap-2"
                      >
                        <Check className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#D6B779] shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </p>
                    ))}
                  </div>

                  {!user && (
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="w-full min-h-[38px] py-2 text-xs font-medium rounded-lg border border-[#9A7B3E]/40 dark:border-[#D6B779]/40 text-[#9A7B3E] dark:text-[#D6B779] hover:bg-[#9A7B3E]/10 dark:hover:bg-[#D6B779]/10 transition-colors cursor-pointer"
                    >
                      Sign in to earn &amp; sync Luxora Rewards
                    </button>
                  )}
                </div>
              </section>

              {/* 2. DIETARY PREFERENCES */}
              <section
                aria-labelledby="dietary-preferences-heading"
                className="pt-6 border-t border-black/10 dark:border-white/10"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h3
                      id="dietary-preferences-heading"
                      className="font-display text-xl font-semibold text-[#171717] dark:text-[#F8F5EF]"
                    >
                      Dietary Preferences
                    </h3>
                    <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-0.5 leading-relaxed">
                      Selected restrictions automatically filter the menu, Chef&apos;s Recommendations, and AI Concierge.
                    </p>
                  </div>
                  {dietaryPrefs.length > 0 && (
                    <button
                      type="button"
                      onClick={clearDietaryPrefs}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline whitespace-nowrap shrink-0 cursor-pointer pt-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <div className="mt-3 mb-4 flex items-center justify-between text-xs text-[#6B655C] dark:text-[#969086]">
                  <span>
                    {dietaryPrefs.length === 0
                      ? 'Showing full culinary repertoire'
                      : `${dietaryPrefs.length} active restriction${dietaryPrefs.length === 1 ? '' : 's'}`}
                  </span>
                  <span className="font-mono-num font-medium text-[#171717] dark:text-[#F8F5EF]">
                    {matchingCount} {matchingCount === 1 ? 'dish' : 'dishes'} available
                  </span>
                </div>

                <div className="space-y-2.5">
                  {DIETARY_OPTIONS.map((opt) => {
                    const active = dietaryPrefs.includes(opt.tag);
                    const totalForTag = perTagCounts.get(opt.tag) ?? 0;

                    return (
                      <button
                        key={opt.tag}
                        type="button"
                        role="switch"
                        aria-checked={active}
                        onClick={() => toggleDietaryPref(opt.tag)}
                        className={`w-full min-h-[48px] text-left px-4 py-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                          active
                            ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/10 dark:bg-[#D6B779]/14'
                            : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#141414] hover:border-[#9A7B3E]/50 dark:hover:border-[#D6B779]/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-[#171717] dark:text-[#F8F5EF]">
                            <span>{opt.tag}</span>
                            <span className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086]">
                              · {totalForTag}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#6B655C] dark:text-[#A9A295]">
                            {opt.description}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? 'bg-[#9A7B3E] border-[#9A7B3E] text-white dark:bg-[#D6B779] dark:border-[#D6B779] dark:text-[#101010]'
                              : 'border-black/20 dark:border-white/20'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {dietaryPrefs.length > 0 && matchingCount === 0 && (
                  <div className="mt-3 p-3 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      No single dish matches all selected restrictions together. Deselect one restriction to see matching selections.
                    </span>
                  </div>
                )}

                {dietaryPrefs.length > 0 && matchingCount > 0 && activeView !== 'menu' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      navigateTo('menu');
                    }}
                    className="mt-4 w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span>Explore {matchingCount} Matching Menu Items</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </section>

              {/* 2. DISPLAY & HOSPITALITY PREFERENCES */}
              <section className="pt-6 border-t border-black/10 dark:border-white/10 space-y-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                  Display &amp; Hospitality
                </h3>

                {/* Theme */}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium">Appearance</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#141414] hover:border-[#9A7B3E] dark:hover:border-[#D6B779] transition-colors cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Moon className="w-3.5 h-3.5 text-[#D6B779]" />
                        <span>Obsidian Dark</span>
                      </>
                    ) : (
                      <>
                        <Sun className="w-3.5 h-3.5 text-[#9A7B3E]" />
                        <span>Warm Ivory</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Language */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-2">
                    Language
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['en', 'si', 'ta'] as LanguageCode[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLanguage(code)}
                        className={`min-h-[40px] py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          language === code
                            ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/12 dark:bg-[#D6B779]/16 text-[#171717] dark:text-[#F8F5EF]'
                            : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#141414] text-[#4F4A43] dark:text-[#CFC8BC]'
                        }`}
                      >
                        {code === 'en' ? 'English' : code === 'si' ? 'සිංහල' : 'தமிழ்'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Currency */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-2">
                    Display Currency
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['LKR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCurrency(c)}
                        className={`min-h-[40px] py-2 text-xs font-mono-num rounded-lg border transition-colors cursor-pointer ${
                          currency === c
                            ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/12 dark:bg-[#D6B779]/16 text-[#171717] dark:text-[#F8F5EF]'
                            : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#141414] text-[#4F4A43] dark:text-[#CFC8BC]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Touch Haptics */}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium">Touch Haptics</span>
                  <button
                    type="button"
                    onClick={() => setHapticsEnabled(!hapticsEnabled)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      hapticsEnabled
                        ? 'border-[#9A7B3E] dark:border-[#D6B779] text-[#9A7B3E] dark:text-[#D6B779] bg-[#9A7B3E]/8 dark:bg-[#D6B779]/10'
                        : 'border-black/12 dark:border-white/12 text-[#6B655C] dark:text-[#969086]'
                    }`}
                  >
                    {hapticsEnabled ? 'Enabled' : 'Muted'}
                  </button>
                </div>
              </section>
            </div>

            {/* Footer Account Section */}
            <div className="px-6 py-4 border-t border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#141414]">
              {user ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{user.displayName || 'LUXORA Guest'}</p>
                    <p className="text-[11px] text-[#6B655C] dark:text-[#969086] truncate">
                      {user.email} · Synced
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg border border-black/15 dark:border-white/15 hover:border-[#9A7B3E] dark:hover:border-[#D6B779] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.signOut}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-[#6B655C] dark:text-[#969086]">
                    Preferences are saved locally on this device. Sign in to sync across stays.
                  </p>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="w-full min-h-[42px] py-2.5 text-xs font-semibold rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
                  >
                    {t.signIn}
                  </button>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
