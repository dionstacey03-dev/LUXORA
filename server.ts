import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { generateWithModelFallback } from './src/lib/gemini-resilience.ts';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './src/lib/auth.ts';
import { registerLuxoraRoutes } from './src/server/luxora-api.ts';
import { CANONICAL_MENU, DEFAULT_PROMOTIONS } from './src/data/menuCatalog.ts';
import type {
  ConciergeResponse,
  LanguageCode,
  MenuItem,
  SommelierPairingResponse,
} from './src/types/luxora.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Better Auth must receive the raw request before express.json parses its body.
app.all('/api/auth/*', toNodeHandler(auth));
app.use(express.json({ limit: '512kb' }));
registerLuxoraRoutes(app);

// Bounded in-process limiter. Configure shared Redis storage for multi-instance production.
import { createFixedWindowLimiter } from './src/lib/rate-limit.ts';

if (process.env.VERCEL) {
  // Vercel terminates TLS and forwards requests through one trusted proxy layer.
  app.set('trust proxy', 1);
}

function rateLimit(maxRequests: number, windowMs: number) {
  const limiter = createFixedWindowLimiter({ maxRequests, windowMs, maxKeys: 10_000 });
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const decision = limiter.check(ip);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(decision.resetAt / 1000)));
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000))));
      return res.status(429).json({ error: 'Too many requests. Please pause briefly and try again.' });
    }
    return next();
  };
}

// Server-side Gemini client initialization
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Authoritative server-side order calculation & validation
app.post('/api/orders/calculate', rateLimit(60, 60_000), (req: Request, res: Response) => {
  try {
    const { items, discountCode } = req.body as {
      items?: Array<{ dishId: string; quantity: number; customization?: string; notes?: string }>;
      discountCode?: string;
    };

    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      return res.status(400).json({ error: 'Order must contain between 1 and 30 line items.' });
    }

    const catalogMap = new Map<string, { id: string; name: string; priceLkr: number; available: boolean }>();
    for (const item of CANONICAL_MENU) {
      catalogMap.set(item.id, item);
    }
    let subtotalLkr = 0;
    const validatedItems = [];

    for (const reqItem of items) {
      if (!reqItem || typeof reqItem.dishId !== 'string') {
        return res.status(400).json({ error: 'Invalid menu item identifier.' });
      }
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 25) {
        return res.status(400).json({ error: 'Quantity must be between 1 and 25.' });
      }
      const dish = catalogMap.get(reqItem.dishId);
      if (!dish || !dish.available) {
        return res.status(400).json({ error: `Selected item "${reqItem.dishId}" is currently unavailable.` });
      }
      const lineTotalLkr = Math.round(dish.priceLkr * qty);
      subtotalLkr += lineTotalLkr;
      validatedItems.push({
        dishId: dish.id,
        name: dish.name,
        quantity: qty,
        unitPriceLkr: dish.priceLkr,
        lineTotalLkr,
        ...(reqItem.customization ? { customization: String(reqItem.customization).slice(0, 120) } : {}),
        ...(reqItem.notes ? { notes: String(reqItem.notes).slice(0, 180) } : {}),
      });
    }

    let discountLkr = 0;
    let appliedCode: string | undefined;
    if (discountCode && typeof discountCode === 'string') {
      const normalized = discountCode.trim().toUpperCase();
      const promo = DEFAULT_PROMOTIONS.find((p) => p.code === normalized && p.active);
      if (!promo) {
        return res.status(400).json({ error: `Promo code "${normalized}" is invalid or expired.` });
      }
      if (subtotalLkr < promo.minOrderLkr) {
        return res.status(400).json({
          error: `Promo code "${normalized}" requires a minimum order of LKR ${promo.minOrderLkr.toLocaleString()}.`,
        });
      }
      discountLkr = Math.round((subtotalLkr * promo.discountPercent) / 100);
      appliedCode = promo.code;
    }

    const netAfterDiscount = Math.max(0, subtotalLkr - discountLkr);
    const serviceChargeLkr = Math.round(netAfterDiscount * 0.1);
    const taxLkr = Math.round((netAfterDiscount + serviceChargeLkr) * 0.1);
    const totalLkr = netAfterDiscount + serviceChargeLkr + taxLkr;

    return res.json({
      items: validatedItems,
      subtotalLkr,
      discountLkr,
      appliedCode,
      serviceChargeLkr,
      taxLkr,
      totalLkr,
    });
  } catch (err) {
    console.error('Order calculation failed:', err);
    return res.status(500).json({ error: 'Unable to validate order calculation.' });
  }
});

// Graceful deterministic concierge fallback when Gemini API is unavailable
function buildFallbackConcierge(queryText: string, language: LanguageCode, menu: MenuItem[]): ConciergeResponse {
  const q = queryText.toLowerCase();
  const availableMenu = menu.filter((m) => m.available);

  let pool = availableMenu;
  if (q.includes('spicy') || q.includes('hot') || q.includes('fiery') || q.includes('සැර') || q.includes('கார')) {
    pool = availableMenu.filter((m) => m.spiceLevel === 'hot' || m.spiceLevel === 'fiery');
  } else if (q.includes('seafood') || q.includes('crab') || q.includes('prawn') || q.includes('fish') || q.includes('මුහුදු') || q.includes('கடல்')) {
    pool = availableMenu.filter((m) => m.dietary.includes('Seafood'));
  } else if (q.includes('veg') || q.includes('vegan') || q.includes('plant')) {
    pool = availableMenu.filter((m) => m.dietary.includes('Vegetarian') || m.dietary.includes('Vegan'));
  } else if (q.includes('5,000') || q.includes('5000') || q.includes('budget') || q.includes('under')) {
    pool = availableMenu.filter((m) => m.priceLkr <= 5000 && m.category === 'food');
  } else if (q.includes('steak') || q.includes('wagyu') || q.includes('drink') || q.includes('pair')) {
    pool = availableMenu.filter((m) => m.id === 'con-wagyu-steak' || m.id === 'sig-obsidian-tonic' || m.id === 'sig-saffron-elixir');
  } else if (q.includes('special') || q.includes('chef')) {
    pool = availableMenu.filter((m) => m.isChefSpecial || m.isTodaysSpecial);
  }

  if (pool.length === 0) pool = availableMenu;

  const picked = pool
    .slice()
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 3);

  const greetings: Record<LanguageCode, string> = {
    en: 'Good evening, distinguished guest. Welcome to LUXORA.',
    si: 'ආයුබෝවන්, ගෞරවනීය අමුත්තා. LUXORA වෙත සාදරයෙන් පිළිගනිමු.',
    ta: 'வணக்கம், மதிப்பிற்குரிய விருந்தினரே. LUXORA-விற்கு நல்வரவு.',
  };

  const messages: Record<LanguageCode, string> = {
    en: 'Based on your palate, our culinary brigade recommends these available selections prepared fresh to order.',
    si: 'ඔබේ රුචිකත්වය අනුව, අපගේ සූපශාස්ත්‍ර කණ්ඩායම මෙම නැවුම් ආහාර වර්ග නිර්දේශ කරයි.',
    ta: 'உங்கள் விருப்பத்திற்கு ஏற்ப, எங்கள் சமையல் குழுவினர் இந்த புதிய உணவுகளை பரிந்துரைக்கிறார்கள்.',
  };

  return {
    greeting: greetings[language],
    message: messages[language],
    recommendations: picked.map((d) => ({
      dishId: d.id,
      reason: `${d.cuisine} signature (${d.spiceLevel} spice · LKR ${d.priceLkr.toLocaleString()}) — ${d.description}`,
    })),
    pairingNote: 'Pair with the LUXORA Smoked Saffron & Gold Elixir for an elevated finish.',
    fallbackUsed: true,
  };
}

function getLanguageInstruction(lang: LanguageCode): string {
  if (lang === 'si') {
    return 'Respond warmly in natural Sinhala (සිංහල) while keeping wine varietals, appellations, and dish names recognizable.';
  }
  if (lang === 'ta') {
    return 'Respond warmly in natural Tamil (தமிழ்) while keeping wine varietals, appellations, and dish names recognizable.';
  }
  return 'Respond in refined, warm five-star English.';
}

// AI Food Concierge powered by Gemini API (server-side only)
app.post('/api/concierge', rateLimit(25, 60_000), async (req: Request, res: Response) => {
  const { query, language = 'en', dietaryPreferences = [], activeDishId } = req.body as {
    query?: string;
    language?: LanguageCode;
    dietaryPreferences?: string[];
    activeDishId?: string;
  };

  if (!query || typeof query !== 'string' || query.trim().length < 2 || query.length > 500) {
    return res.status(400).json({ error: 'Please share a concise dining question (2–500 characters).' });
  }

  const lang: LanguageCode = language === 'si' || language === 'ta' ? language : 'en';
  // Never trust a client-submitted menu snapshot for AI recommendations.
  // Only the server-controlled canonical catalog may be used as recommendation context.
  const availableItems = CANONICAL_MENU.filter((item) => item.available);
  const compactMenu = availableItems.map((item) => ({
    id: item.id,
    name: item.name,
    cuisine: item.cuisine,
    category: item.category,
    priceLkr: item.priceLkr,
    spiceLevel: item.spiceLevel,
    dietary: item.dietary,
    allergens: item.allergens,
    isChefSpecial: Boolean(item.isChefSpecial),
    isTodaysSpecial: Boolean(item.isTodaysSpecial),
    pairingSuggestionId: item.pairingSuggestionId || null,
  }));

  if (!ai) {
    return res.json(buildFallbackConcierge(query, lang, availableItems));
  }

  try {
    const langInstruction = getLanguageInstruction(lang);

    const activeDish = activeDishId ? availableItems.find((d) => d.id === activeDishId) : undefined;

    const systemInstruction = `You are the Maître D' and Executive Food Concierge at LUXORA Luxury Dining, an international five-star hotel restaurant in Colombo.
Tone: Refined, warm, poised, attentive, and deeply knowledgeable about global gastronomy.
Strict Rules:
1. Recommend ONLY actual available items from the provided JSON menu catalog using their exact "id" values.
2. Respect the guest's dietary preferences: ${dietaryPreferences.length > 0 ? dietaryPreferences.join(', ') : 'None specified'}.
3. If the guest asks for a price budget (e.g., under LKR 5,000), strictly verify priceLkr <= budget.
4. Keep "greeting" to 1 short sentence, "message" to 2-3 concise sentences explaining the culinary rationale, and provide 2 to 4 recommendations with concise 1-sentence reasons.
5. ${langInstruction}`;

    const promptPayload = `Guest request: "${query.trim()}"
${activeDish ? `Guest is currently viewing dish: ${activeDish.name} (${activeDish.id}, ${activeDish.cuisine}, LKR ${activeDish.priceLkr}).` : ''}
Available Menu Catalog (JSON):
${JSON.stringify(compactMenu)}`;

    const response = await generateWithModelFallback(
      (model) => ai.models.generateContent({
      model,
      contents: promptPayload,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            greeting: { type: Type.STRING, description: 'Polite five-star welcome line.' },
            message: { type: Type.STRING, description: 'Concise culinary explanation of recommendations.' },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dishId: { type: Type.STRING, description: 'Exact menu item ID from catalog.' },
                  reason: { type: Type.STRING, description: 'Why this dish matches the guest request.' },
                },
                required: ['dishId', 'reason'],
              },
            },
            pairingNote: { type: Type.STRING, description: 'Optional complementary beverage or dessert pairing.' },
          },
          required: ['greeting', 'message', 'recommendations'],
        },
      },
      }),
      ['gemini-4-hydrogen', 'gemini-3.8-flash'],
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as ConciergeResponse;
    const validIds = new Set(availableItems.map((i) => i.id));
    const filteredRecs = Array.isArray(parsed.recommendations)
      ? parsed.recommendations.filter((r) => r && validIds.has(r.dishId)).slice(0, 4)
      : [];

    if (filteredRecs.length === 0) {
      return res.json(buildFallbackConcierge(query, lang, availableItems));
    }

    return res.json({
      greeting: parsed.greeting || 'Welcome to LUXORA.',
      message: parsed.message || 'Here are our bespoke selections for your evening.',
      recommendations: filteredRecs,
      pairingNote: parsed.pairingNote,
      fallbackUsed: false,
    });
  } catch (error) {
    console.error('Gemini Concierge error:', error);
    return res.json(buildFallbackConcierge(query, lang, availableItems));
  }
});

// AI Sommelier Wine Pairing powered by LUXORA Concierge logic (server-side only)
app.post('/api/concierge/sommelier', rateLimit(30, 60_000), async (req: Request, res: Response) => {
  const {
    dishId,
    dish,
    language = 'en',
    dietaryPreferences = [],
    variationHint,
  } = req.body as {
    dishId?: string;
    dish?: Partial<MenuItem>;
    language?: LanguageCode;
    dietaryPreferences?: string[];
    variationHint?: boolean;
  };

  const canonicalDish =
    typeof dishId === 'string'
      ? CANONICAL_MENU.find((m) => m.id === dishId)
      : undefined;

  const resolvedName = String(canonicalDish?.name || dish?.name || '').trim().slice(0, 120);
  if (resolvedName.length < 2) {
    return res.status(400).json({ error: 'A valid dish selection is required for sommelier pairing.' });
  }

  const resolvedCuisine = String(canonicalDish?.cuisine || dish?.cuisine || 'International').slice(0, 60);
  const resolvedCategory = String(canonicalDish?.category || dish?.category || 'food').slice(0, 40);
  const resolvedSpice = String(canonicalDish?.spiceLevel || dish?.spiceLevel || 'mild').slice(0, 20);
  const resolvedDescription = String(canonicalDish?.description || dish?.description || '').slice(0, 400);
  const resolvedIngredients = Array.isArray(canonicalDish?.ingredients || dish?.ingredients)
    ? (canonicalDish?.ingredients || dish?.ingredients || []).slice(0, 15).map((s) => String(s).slice(0, 60))
    : [];
  const resolvedDietary = Array.isArray(canonicalDish?.dietary || dish?.dietary)
    ? (canonicalDish?.dietary || dish?.dietary || []).slice(0, 10).map((s) => String(s).slice(0, 40))
    : [];
  const cleanGuestDietary = Array.isArray(dietaryPreferences)
    ? dietaryPreferences.slice(0, 10).map((s) => String(s).slice(0, 40))
    : [];

  if (!ai) {
    return res.status(503).json({
      error: 'AI Sommelier is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
    });
  }

  const lang: LanguageCode = language === 'si' || language === 'ta' ? language : 'en';
  const beveragePool = CANONICAL_MENU.filter(
    (m) =>
      m.available &&
      ['signature_beverages', 'mocktails', 'hot_drinks', 'cold_drinks', 'fresh_juices'].includes(m.category)
  ).map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    dietary: b.dietary,
  }));

  try {
    const langInstruction = getLanguageInstruction(lang);
    const isHalalGuest = cleanGuestDietary.some((d) => d.toLowerCase() === 'halal') || resolvedDietary.includes('Halal');

    const systemInstruction = `You are the Head Sommelier and AI Culinary Concierge at LUXORA Luxury Dining, an international five-star hotel restaurant in Colombo.
Your task is to analyze a single dish's flavor profile (aromatics, richness, acidity, spice heat, cooking technique, and core ingredients) and suggest an authoritative, tailored fine wine pairing.
Strict Rules:
1. Recommend a specific, real-world fine wine varietal/appellation and producer or vintage style suited to the dish's flavor profile (for fiery or spiced Asian dishes, balance heat with off-dry aromatics or vibrant acidity; for Wagyu/rich proteins, balance fat and umami with structured tannins; for delicate seafood, match salinity with crisp mineral whites or sparkling).
2. In "flavorProfileMatch", explain in 2 concise, evocative sentences how the wine's acidity, tannins, sweetness, or aromatics interact with the specific ingredients and spice level of this dish.
3. Provide 3 concise tasting notes in "tastingNotes" (2-4 words each).
4. Provide exact glassware and serving temperature in "servingTemperature" (1 short line).
5. Also select the single best complementary zero-proof beverage from LUXORA's in-house beverage list using its exact "id" in "zeroProofDishId" and a brief 1-sentence pairing rationale in "zeroProofNote" — especially attentive if the guest observes Halal or non-alcoholic preferences (${isHalalGuest ? 'Guest/dish includes Halal preference: make the zero-proof pairing equally compelling' : 'Provide as a refined cellar alternative'}).
6. ${variationHint ? 'Offer an unexpected, elevated second-bottle perspective (e.g., grower Champagne, skin-contact amber, or cool-climate alternative) distinct from the most obvious textbook pairing.' : 'Choose the premier benchmark pairing for this flavor profile.'}
7. ${langInstruction}`;

    const promptPayload = `Dish Flavor Profile:
- Name: ${resolvedName}
- Cuisine: ${resolvedCuisine}
- Category: ${resolvedCategory}
- Spice Level: ${resolvedSpice}
- Description: ${resolvedDescription}
- Key Ingredients: ${resolvedIngredients.join(', ') || 'Chef signature blend'}
- Dish Dietary Tags: ${resolvedDietary.join(', ') || 'Traditional'}
- Guest Dietary Preferences: ${cleanGuestDietary.join(', ') || 'None specified'}

LUXORA In-House Zero-Proof Beverages (JSON):
${JSON.stringify(beveragePool)}`;

    const response = await generateWithModelFallback(
      (model) => ai.models.generateContent({
      model,
      contents: promptPayload,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            wineName: {
              type: Type.STRING,
              description: 'Specific wine title, appellation, or benchmark vintage style.',
            },
            varietalAndRegion: {
              type: Type.STRING,
              description: 'Grape varietal and wine region, separated by a middle dot.',
            },
            flavorProfileMatch: {
              type: Type.STRING,
              description: '2-sentence sommelier explanation linking wine structure to the dish flavor profile.',
            },
            tastingNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 concise tasting descriptors.',
            },
            servingTemperature: {
              type: Type.STRING,
              description: 'Recommended serving temperature and glass style.',
            },
            zeroProofDishId: {
              type: Type.STRING,
              description: 'Exact id from the LUXORA zero-proof beverage list.',
            },
            zeroProofNote: {
              type: Type.STRING,
              description: '1-sentence rationale for the in-house zero-proof alternative.',
            },
          },
          required: [
            'wineName',
            'varietalAndRegion',
            'flavorProfileMatch',
            'tastingNotes',
            'servingTemperature',
          ],
        },
      },
      }),
      ['gemini-4-hydrogen', 'gemini-3.8-flash'],
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      wineName?: string;
      varietalAndRegion?: string;
      flavorProfileMatch?: string;
      tastingNotes?: string[];
      servingTemperature?: string;
      zeroProofDishId?: string;
      zeroProofNote?: string;
    };

    if (!parsed.wineName || !parsed.flavorProfileMatch) {
      return res.status(502).json({
        error: 'Unable to compose a sommelier recommendation right now. Please try again.',
      });
    }

    const matchedZeroProof = parsed.zeroProofDishId
      ? beveragePool.find((b) => b.id === parsed.zeroProofDishId)
      : undefined;

    const result: SommelierPairingResponse = {
      wineName: parsed.wineName.trim(),
      varietalAndRegion: (parsed.varietalAndRegion || 'Sommelier Cellar Selection').trim(),
      flavorProfileMatch: parsed.flavorProfileMatch.trim(),
      tastingNotes: Array.isArray(parsed.tastingNotes)
        ? parsed.tastingNotes.slice(0, 4).map((n) => String(n).trim()).filter(Boolean)
        : [],
      servingTemperature: (parsed.servingTemperature || 'Served at cellar temperature').trim(),
      ...(matchedZeroProof
        ? {
            zeroProofAlternative: {
              dishId: matchedZeroProof.id,
              name: matchedZeroProof.name,
              note: (parsed.zeroProofNote || matchedZeroProof.description).trim(),
            },
          }
        : {}),
    };

    return res.json(result);
  } catch (error) {
    console.error('Gemini Sommelier pairing error:', error);
    const msg = error instanceof Error ? error.message : 'Unable to reach AI Sommelier.';
    const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 502;
    return res.status(status).json({
      error:
        status === 429
          ? 'The Sommelier AI service is temporarily busy. Please pause briefly and retry.'
          : 'Unable to retrieve a live Sommelier wine pairing right now. Please try again.',
    });
  }
});

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'luxora-dining' });
});

// Normalize rejected async API handlers into safe JSON responses.
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled LUXORA API error:', error);
  if (res.headersSent) return;
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUXORA Luxury Dining server running on http://0.0.0.0:${PORT}`);
  });
}

// Vercel imports this module as a serverless Express handler. Local development
// and traditional Node hosts still start the listener and attach Vite/static UI.
if (!process.env.VERCEL) {
  void startServer();
}

export default app;
