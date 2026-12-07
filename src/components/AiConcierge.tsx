import React, { useState } from 'react';
import { Send, Sparkles, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { formatPrice, TRANSLATIONS } from '../data/i18n.ts';
import type { ConciergeResponse } from '../types/luxora.ts';

interface ChatExchange {
  id: string;
  query: string;
  response: ConciergeResponse;
}

const SAMPLE_PROMPTS = [
  'What should I eat tonight?',
  'Recommend something spicy',
  'What are your best seafood dishes?',
  'Suggest a vegetarian dinner',
  'Recommend a meal under LKR 5,000',
  'Which drink goes best with the Wagyu steak?',
  "What are today's chef specials?",
  'Recommend a complete three-course dinner',
];

export const AiConcierge: React.FC = () => {
  const { language, currency, dietaryPrefs, menuItems, openDishDetail, addToCart } = useLuxora();
  const t = TRANSLATIONS[language];

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchanges, setExchanges] = useState<ChatExchange[]>([]);

  const askConcierge = async (questionText: string) => {
    const clean = questionText.trim();
    if (clean.length < 2 || loading) return;

    setLoading(true);
    setError(null);
    setPrompt('');

    try {
      const res = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          language,
          dietaryPreferences: dietaryPrefs,
          menuSnapshot: menuItems,
        }),
      });
      const data = (await res.json()) as ConciergeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to reach our culinary concierge.');
      }

      setExchanges((prev) => [
        { id: `ex_${Date.now()}`, query: clean, response: data },
        ...prev,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach our culinary concierge.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askConcierge(prompt);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-28 md:pb-16">
      <div className="mb-8 pb-6 border-b border-black/10 dark:border-white/10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
          Five-Star Maître D&apos; &amp; Sommelier Intelligence
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold">{t.conciergeTitle}</h1>
        <p className="mt-2 text-sm text-[#4F4A43] dark:text-[#CFC8BC] max-w-2xl">
          Ask in English, Sinhala (සිංහල), or Tamil (தமிழ்). Our concierge recommends strictly from live available dishes tailored to your palate, spice preference, budget, and dietary profile.
        </p>
      </div>

      {/* Prompt Composer */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            maxLength={500}
            placeholder={t.conciergePromptPlaceholder}
            className="flex-1 px-4 py-3.5 text-sm rounded-xl bg-white dark:bg-[#171717] border border-black/15 dark:border-white/15 focus:outline-none focus:border-[#D6B779]"
          />
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 2}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 disabled:opacity-45 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Consulting Chef...' : t.askConcierge}</span>
          </button>
        </div>
      </form>

      {/* Quick Inquiry Chips */}
      <div className="mb-10">
        <p className="text-xs text-[#6B655C] dark:text-[#969086] mb-2.5">Curated Inquiries</p>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => askConcierge(sample)}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 hover:border-[#9A7B3E] dark:hover:border-[#D6B779] transition-colors cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading && (
        <div className="mb-8 p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 animate-pulse space-y-3">
          <div className="h-4 w-48 bg-black/10 dark:bg-white/10 rounded" />
          <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded" />
          <div className="h-3 w-2/3 bg-black/10 dark:bg-white/10 rounded" />
        </div>
      )}

      {/* Concierge Exchanges */}
      <div className="space-y-8">
        {exchanges.length === 0 && !loading && (
          <div className="p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 text-center">
            <Sparkles className="w-7 h-7 text-[#9A7B3E] dark:text-[#D6B779] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-semibold">Good Evening. How May We Guide Your Palate?</h2>
            <p className="mt-2 text-sm text-[#6B655C] dark:text-[#969086] max-w-lg mx-auto">
              Select a curated inquiry above or describe your mood—spicy lagoon seafood, gluten-free selections, or a multi-course celebration.
            </p>
          </div>
        )}

        {exchanges.map((ex) => (
          <motion.div
            key={ex.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-6"
          >
            <div className="pb-4 border-b border-black/8 dark:border-white/8">
              <p className="text-xs uppercase tracking-wider text-[#6B655C] dark:text-[#969086]">Your Inquiry</p>
              <p className="font-display text-2xl font-semibold mt-1">&ldquo;{ex.query}&rdquo;</p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-[#9A7B3E] dark:text-[#D6B779] mb-1">
                {ex.response.greeting}
              </p>
              <p className="text-sm leading-relaxed text-[#171717] dark:text-[#F8F5EF]/90">
                {ex.response.message}
              </p>
              {ex.response.pairingNote && (
                <p className="mt-3 text-xs text-[#6B655C] dark:text-[#A9A295]">
                  Sommelier Note: {ex.response.pairingNote}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ex.response.recommendations.map((rec) => {
                const dish = menuItems.find((m) => m.id === rec.dishId);
                if (!dish) return null;
                return (
                  <div
                    key={dish.id}
                    className="p-4 rounded-xl bg-[#F8F5EF] dark:bg-[#101010] border border-black/8 dark:border-white/8 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#9A7B3E] dark:text-[#D6B779]">
                        <span>{dish.cuisine} · {dish.prepTimeMinutes} min</span>
                        <span className="font-mono-num font-medium">
                          {formatPrice(dish.priceLkr, currency, language)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openDishDetail(dish)}
                        className="font-display text-xl font-semibold text-left mt-1 hover:text-[#9A7B3E] dark:hover:text-[#D6B779] cursor-pointer"
                      >
                        {dish.name}
                      </button>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4F4A43] dark:text-[#CFC8BC]">
                        {rec.reason}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/8 dark:border-white/8">
                      <button
                        type="button"
                        onClick={() => openDishDetail(dish)}
                        className="text-xs font-medium text-[#4F4A43] dark:text-[#CFC8BC] hover:underline cursor-pointer"
                      >
                        Inspect Dish
                      </button>
                      <button
                        type="button"
                        onClick={() => addToCart(dish)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
                      >
                        <Utensils className="w-3.5 h-3.5" /> Add to Order
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
