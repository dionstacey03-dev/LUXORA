import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthDialog } from './components/AuthDialog.tsx';
import { AiConcierge } from './components/AiConcierge.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { DishDetailModal } from './components/DishDetailModal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { GuestSettingsDrawer } from './components/GuestSettingsDrawer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { MenuExplorer, type SpotlightFilter } from './components/MenuExplorer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OrdersPage } from './components/OrdersPage.tsx';
import { ReservationPage } from './components/ReservationPage.tsx';
import { LuxoraProvider, useLuxora } from './context/LuxoraContext.tsx';
import type { CuisineType } from './types/luxora.ts';

function LuxoraShell() {
  const { activeView, navigateTo, toastMessage } = useLuxora();
  const [selectedCuisine, setSelectedCuisine] = useState<CuisineType | 'All'>('All');
  const [selectedSpotlight, setSelectedSpotlight] = useState<SpotlightFilter>('none');
  const [showBackToTop, setShowBackToTop] = useState(false);

  const handleSelectCuisine = (cuisine: CuisineType | 'All') => {
    setSelectedCuisine(cuisine);
    setSelectedSpotlight('none');
  };

  const handleExploreRecommendations = () => {
    setSelectedCuisine('All');
    setSelectedSpotlight('chef');
    navigateTo('menu');
  };

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 480);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#171717] dark:bg-[#101010] dark:text-[#F8F5EF]">
      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeView === 'home' && (
              <HomePage
                onSelectCuisine={handleSelectCuisine}
                onExploreRecommendations={handleExploreRecommendations}
              />
            )}
            {activeView === 'menu' && (
              <MenuExplorer
                initialCuisine={selectedCuisine}
                initialSpotlight={selectedSpotlight}
              />
            )}
            {activeView === 'concierge' && <AiConcierge />}
            {activeView === 'reservations' && <ReservationPage />}
            {activeView === 'orders' && <OrdersPage />}
            {activeView === 'admin' && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>

      <DishDetailModal />
      <CartDrawer />
      <GuestSettingsDrawer />
      <AuthDialog />

      {/* Back to top button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll back to top"
            className="hidden md:flex fixed bottom-6 right-6 z-30 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] border border-white/15 shadow-lg cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Toast confirmation banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#F8F5EF] dark:text-[#101010] border border-[#D6B779]/40 text-xs font-medium shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LuxoraProvider>
          <LuxoraShell />
        </LuxoraProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
