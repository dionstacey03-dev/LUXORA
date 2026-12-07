import React, { useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChefHat,
  Home,
  Menu as MenuIcon,
  Moon,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { useLuxora, type ActiveView } from '../context/LuxoraContext.tsx';
import { DIETARY_OPTIONS } from '../data/dietaryOptions.ts';
import { TRANSLATIONS } from '../data/i18n.ts';
import type { CurrencyCode, LanguageCode } from '../types/luxora.ts';

export const Navbar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    currency,
    setCurrency,
    activeView,
    navigateTo,
    cart,
    setCartOpen,
    user,
    isAdmin,
    signInWithGoogle,
    logout,
    hapticsEnabled,
    setHapticsEnabled,
    dietaryPrefs,
    toggleDietaryPref,
    clearDietaryPrefs,
    setSettingsOpen,
  } = useLuxora();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const t = TRANSLATIONS[language];
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'home', label: t.navHome },
    { id: 'menu', label: t.navMenu },
    { id: 'concierge', label: t.navConcierge },
    { id: 'reservations', label: t.navReserve },
    { id: isAdmin ? 'admin' : 'orders', label: isAdmin ? t.navAdmin : 'Orders' },
  ];

  const handleMobileNav = (view: ActiveView) => {
    navigateTo(view);
    setMobileDrawerOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#F8F5EF]/90 dark:bg-[#101010]/90 backdrop-blur-md border-b border-black/8 dark:border-white/8">
        {/* Scroll progress hairline */}
        <motion.div
          style={{ scaleX, transformOrigin: '0%' }}
          className="h-[2px] w-full bg-[#9A7B3E] dark:bg-[#D6B779]"
        />

        {/* Strict 3-Zone Top Bar Contract */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.18em] text-[#171717] dark:text-[#F8F5EF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D6B779] rounded"
          >
            LUXORA
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#9A7B3E] dark:text-[#D6B779]'
                      : 'text-[#4F4A43] dark:text-[#CFC8BC] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="luxora-nav-underline"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#9A7B3E] dark:bg-[#D6B779]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Animated Theme Toggle + Primary Order Bag CTA + Mobile Drawer trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={
                dietaryPrefs.length > 0
                  ? `Open user settings (${dietaryPrefs.length} dietary filters active)`
                  : 'Open user settings and dietary preferences'
              }
              title={
                dietaryPrefs.length > 0
                  ? `User Settings · ${dietaryPrefs.join(', ')}`
                  : 'User Settings & Dietary Preferences'
              }
              className={`relative min-h-[40px] min-w-[40px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg border transition-colors cursor-pointer ${
                dietaryPrefs.length > 0
                  ? 'border-[#9A7B3E] dark:border-[#D6B779] text-[#9A7B3E] dark:text-[#D6B779] bg-[#9A7B3E]/8 dark:bg-[#D6B779]/10'
                  : 'border-black/12 dark:border-white/12 text-[#171717] dark:text-[#F8F5EF] hover:border-[#9A7B3E] dark:hover:border-[#D6B779]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              {dietaryPrefs.length > 0 && (
                <span className="font-mono-num text-[11px] font-semibold">
                  {dietaryPrefs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-black/12 dark:border-white/12 text-[#171717] dark:text-[#F8F5EF] hover:border-[#9A7B3E] dark:hover:border-[#D6B779] transition-colors cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="w-4 h-4 text-[#D6B779]" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Moon className="w-4 h-4 text-[#171717]" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Order</span>
              <span className="font-mono-num">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open hospitality drawer"
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-black/12 dark:border-white/12"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Hospitality Menu Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-sm" onClick={() => setMobileDrawerOpen(false)}>
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto h-full w-80 max-w-[85vw] bg-[#F8F5EF] dark:bg-[#171717] text-[#171717] dark:text-[#F8F5EF] border-l border-black/10 dark:border-white/10 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
                  <span className="font-display text-2xl tracking-[0.16em] font-semibold">LUXORA</span>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close navigation drawer"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-1">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobileNav(item.id)}
                      className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                        activeView === item.id
                          ? 'bg-[#9A7B3E]/12 dark:bg-[#D6B779]/15 text-[#9A7B3E] dark:text-[#D6B779]'
                          : 'hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleMobileNav('orders')}
                      className="w-full text-left px-3 py-3 rounded-lg text-base font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      My Orders
                    </button>
                  )}
                </div>

                <div className="mt-6 pt-5 border-t border-black/10 dark:border-white/10 space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-2">
                      Language
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['en', 'si', 'ta'] as LanguageCode[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLanguage(code)}
                          className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                            language === code
                              ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/10 dark:bg-[#D6B779]/15'
                              : 'border-black/10 dark:border-white/10'
                          }`}
                        >
                          {code === 'en' ? 'English' : code === 'si' ? 'සිංහල' : 'தமிழ்'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086] mb-2">
                      Display Currency
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['LKR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCurrency(c)}
                          className={`py-2 text-xs font-mono-num rounded-lg border transition-colors ${
                            currency === c
                              ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/10 dark:bg-[#D6B779]/15'
                              : 'border-black/10 dark:border-white/10'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">
                        Dietary Preferences
                      </label>
                      {dietaryPrefs.length > 0 && (
                        <button
                          type="button"
                          onClick={clearDietaryPrefs}
                          className="text-[11px] font-medium text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DIETARY_OPTIONS.map((opt) => {
                        const active = dietaryPrefs.includes(opt.tag);
                        return (
                          <button
                            key={opt.tag}
                            type="button"
                            onClick={() => toggleDietaryPref(opt.tag)}
                            className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                              active
                                ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/12 dark:bg-[#D6B779]/16 text-[#171717] dark:text-[#F8F5EF]'
                                : 'border-black/10 dark:border-white/10 text-[#4F4A43] dark:text-[#CFC8BC]'
                            }`}
                          >
                            <span className="truncate">{opt.tag}</span>
                            {active && (
                              <Check className="w-3.5 h-3.5 shrink-0 text-[#9A7B3E] dark:text-[#D6B779]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm">Touch Haptics</span>
                    <button
                      type="button"
                      onClick={() => setHapticsEnabled(!hapticsEnabled)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                        hapticsEnabled
                          ? 'border-[#9A7B3E] dark:border-[#D6B779] text-[#9A7B3E] dark:text-[#D6B779]'
                          : 'border-black/15 dark:border-white/15 opacity-70'
                      }`}
                    >
                      {hapticsEnabled ? 'Enabled' : 'Muted'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-black/10 dark:border-white/10">
                {user ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#6B655C] dark:text-[#969086] truncate">
                      Signed in as {user.email}
                    </p>
                    <button
                      type="button"
                      onClick={logout}
                      className="w-full py-2.5 text-sm font-medium rounded-lg border border-black/15 dark:border-white/15"
                    >
                      {t.signOut}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="w-full py-3 text-sm font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]"
                  >
                    {t.signIn}
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Thumb-Zone Navigation (<= 15% viewport height combined with header) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F5EF]/95 dark:bg-[#101010]/95 backdrop-blur-md border-t border-black/10 dark:border-white/10 pb-safe"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'home' ? 'text-[#9A7B3E] dark:text-[#D6B779]' : 'text-[#6B655C] dark:text-[#A9A295]'
            }`}
          >
            <Home className="w-4 h-4" />
            <span className="text-[10px] font-medium">Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('menu')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'menu' ? 'text-[#9A7B3E] dark:text-[#D6B779]' : 'text-[#6B655C] dark:text-[#A9A295]'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span className="text-[10px] font-medium">Menu</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('concierge')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'concierge' ? 'text-[#9A7B3E] dark:text-[#D6B779]' : 'text-[#6B655C] dark:text-[#A9A295]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px] font-medium">Concierge</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('reservations')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'reservations' ? 'text-[#9A7B3E] dark:text-[#D6B779]' : 'text-[#6B655C] dark:text-[#A9A295]'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span className="text-[10px] font-medium">Reserve</span>
          </button>
          <button
            type="button"
            onClick={() => (isAdmin ? navigateTo('admin') : setCartOpen(true))}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'admin' ? 'text-[#9A7B3E] dark:text-[#D6B779]' : 'text-[#6B655C] dark:text-[#A9A295]'
            }`}
          >
            {isAdmin ? <ChefHat className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
            <span className="text-[10px] font-medium">{isAdmin ? 'Admin' : `Bag (${cartCount})`}</span>
          </button>
        </div>
      </nav>
    </>
  );
};
