import type { CuisineType, MenuItem } from '../types/luxora.ts';

export const IMG_HERO = '/src/assets/images/hero_luxora_dining_1796480584778.jpg';
export const IMG_SHOWCASE_CEYLON_PLATTER = '/src/assets/images/dish_srilankan_crab_1796480586310.jpg';
export const IMG_SHOWCASE_STEAK = '/src/assets/images/dish_wagyu_steak_1796480586752.jpg';
export const IMG_SHOWCASE_BEVERAGE = '/src/assets/images/beverage_signature_craft_1796480586351.jpg';

const LEGACY_SHARED_IMAGE_PATHS = new Set<string>([
  '/src/assets/images/dish_srilankan_crab_1796480586310.jpg',
  '/src/assets/images/dish_asian_tasting_1796480585556.jpg',
  '/src/assets/images/dish_italian_truffle_1796480586127.jpg',
]);

export interface DishPhotoEntry {
  src: string;
  alt: string;
  objectPosition?: string;
}

/**
 * Strictly 1:1 unique photographic assets per flagship dish ID.
 * No two menu items ever share a photograph path here.
 */
export const DISH_PHOTO_REGISTRY: Record<string, DishPhotoEntry> = {
  'sri-lamprais': {
    src: '/src/assets/images/dish_sri_lamprais_1796481567504.jpg',
    alt: 'Heritage Dutch Burgher Lamprais served in a charred banana leaf with samba rice, frikkadel, seeni sambol, and brinjal pahi',
    objectPosition: 'center center',
  },
  'sri-chicken-kottu': {
    src: '/src/assets/images/dish_sri_kottu_1796481568090.jpg',
    alt: 'Colombo Roast Chicken Kottu garnished with crisp curry leaves and aromatic gravy',
    objectPosition: 'center center',
  },
  'sri-devilled-prawns': {
    src: '/src/assets/images/dish_sri_devilled_prawns.jpg',
    alt: 'Fiery Devilled Jumbo Prawns glazed in tamarind, bell pepper, and chili reduction',
    objectPosition: 'center center',
  },
  'sri-seafood-curry': {
    src: '/src/assets/images/dish_sri_lagoon_crab.jpg',
    alt: 'Jaffna Lagoon Crab & Drumstick Curry with toasted curry leaves and spices',
    objectPosition: 'center center',
  },
  'con-wagyu-steak': {
    src: '/src/assets/images/dish_wagyu_steak_1796480586752.jpg',
    alt: 'A5 Miyazaki Wagyu Tenderloin plated with Perigord black truffle jus and charred shallots',
    objectPosition: 'center center',
  },
  'jpn-sushi': {
    src: '/src/assets/images/dish_jpn_sushi.jpg',
    alt: 'Omakase Reserve Nigiri & Maki platter featuring toro, uni, and seared A5 Wagyu with black truffle',
    objectPosition: 'center center',
  },
  'jpn-ramen': {
    src: '/src/assets/images/dish_jpn_ramen.jpg',
    alt: '18-Hour Black Garlic Chicken Ramen served in a gold-rimmed porcelain bowl with ajitama egg and nori',
    objectPosition: 'center center',
  },
  'ita-risotto': {
    src: '/src/assets/images/dish_ita_risotto.jpg',
    alt: 'Acquerello Black Truffle Risotto with roasted chanterelles and Parmigiano crisp',
    objectPosition: 'center center',
  },
  'ita-alfredo': {
    src: '/src/assets/images/dish_ita_pasta.jpg',
    alt: 'Black Truffle & Parmigiano Tagliatelle Alfredo topped with shaved Umbrian truffle and crisp tuile',
    objectPosition: 'center center',
  },
  'ind-biryani': {
    src: '/src/assets/images/dish_ind_biryani_1796481568229.jpg',
    alt: 'Royal Hyderabadi Dum Chicken Biryani in a hammered copper handi with saffron basmati and mint raita',
    objectPosition: 'center center',
  },
  'tha-pad-thai': {
    src: '/src/assets/images/dish_tha_pad_thai_1796481568559.jpg',
    alt: 'Tamarind King Prawn Pad Thai with crushed peanuts, bean sprouts, and fresh lime',
    objectPosition: 'center center',
  },
  'bak-croissant': {
    src: '/src/assets/images/dish_bak_croissant.jpg',
    alt: 'Isigny Butter Artisanal Croissant sliced to show delicate laminated honeycomb crumb',
    objectPosition: 'center center',
  },
  'bak-danish': {
    src: '/src/assets/images/dish_bak_danish.jpg',
    alt: 'Apricot & Toasted Almond Danish dusted with powdered sugar on black slate',
    objectPosition: 'center center',
  },
  'des-fondant': {
    src: '/src/assets/images/dish_des_fondant_1796481569400.jpg',
    alt: 'Molten 70% Valrhona Chocolate Fondant with liquid ganache core and vanilla bean gelato',
    objectPosition: 'center center',
  },
  'sig-saffron-elixir': {
    src: '/src/assets/images/beverage_signature_craft_1796480586351.jpg',
    alt: 'LUXORA Smoked Saffron & Gold Elixir cocktail garnished with blood orange and 24k gold leaf',
    objectPosition: 'center center',
  },
};

export type EditorialMotif =
  | 'curry'
  | 'wok'
  | 'pizza'
  | 'pasta'
  | 'dimsum'
  | 'sushi'
  | 'steak'
  | 'seafood'
  | 'kebab'
  | 'taco'
  | 'pastry'
  | 'coffee'
  | 'tea'
  | 'cocktail'
  | 'juice'
  | 'dessert';

export interface EditorialPlateSpec {
  motif: EditorialMotif;
  houseOrigin: string;
  accentHex: string;
  surfaceTintDark: string;
  surfaceTintLight: string;
  keyNotes: string[];
  monogram: string;
}

export type ResolvedDishVisual =
  | {
      kind: 'photo';
      src: string;
      alt: string;
      objectPosition: string;
    }
  | {
      kind: 'editorial';
      spec: EditorialPlateSpec;
    };

const CUISINE_HOUSE_META: Record<
  CuisineType,
  { origin: string; accent: string; darkTint: string; lightTint: string }
> = {
  'Sri Lankan': {
    origin: 'Ceylon Heritage Kitchen',
    accent: '#D6B779',
    darkTint: 'from-[#1D1812] via-[#151310] to-[#0E0D0B]',
    lightTint: 'from-[#F4EDE0] via-[#EAE0CE] to-[#E1D4BE]',
  },
  Italian: {
    origin: 'Piedmont & Naples Atelier',
    accent: '#C9A86A',
    darkTint: 'from-[#1B1714] via-[#141210] to-[#0D0C0B]',
    lightTint: 'from-[#F3ECE2] via-[#E8DFD1] to-[#DFD3C0]',
  },
  Chinese: {
    origin: 'Canton & Sichuan Wok',
    accent: '#D2AE6D',
    darkTint: 'from-[#1D1514] via-[#151110] to-[#0E0B0B]',
    lightTint: 'from-[#F4EBE6] via-[#E9DCD4] to-[#E0CFC5]',
  },
  Japanese: {
    origin: 'Kyoto Kaiseki Counter',
    accent: '#C7B07B',
    darkTint: 'from-[#14171A] via-[#111316] to-[#0B0D0F]',
    lightTint: 'from-[#ECEEE9] via-[#E1E4DD] to-[#D6DAD1]',
  },
  Indian: {
    origin: 'Hyderabadi Tandoor House',
    accent: '#D8A657',
    darkTint: 'from-[#1F1711] via-[#16120E] to-[#0F0C0A]',
    lightTint: 'from-[#F5EBDC] via-[#EBDCCA] to-[#E1CEB8]',
  },
  Thai: {
    origin: 'Bangkok Botanical Kitchen',
    accent: '#B9B56F',
    darkTint: 'from-[#151A15] via-[#111511] to-[#0B0E0B]',
    lightTint: 'from-[#ECEFE5] via-[#E0E6D7] to-[#D4DBC9]',
  },
  Continental: {
    origin: 'European Grill & Rotisserie',
    accent: '#D6B779',
    darkTint: 'from-[#191716] via-[#131211] to-[#0B0B0A]',
    lightTint: 'from-[#EFECE6] via-[#E4DFD6] to-[#D9D2C7]',
  },
  'Middle Eastern': {
    origin: 'Levant Charcoal Hearth',
    accent: '#CE9F5E',
    darkTint: 'from-[#1E1712] via-[#16120F] to-[#0E0B09]',
    lightTint: 'from-[#F4ECE0] via-[#EADEC9] to-[#DFCEB5]',
  },
  Mexican: {
    origin: 'Oaxaca Comal & Grill',
    accent: '#C99862',
    darkTint: 'from-[#1D1613] via-[#15110F] to-[#0E0B0A]',
    lightTint: 'from-[#F3EAE2] via-[#E8DBD0] to-[#DECBC0]',
  },
  Korean: {
    origin: 'Seoul Stone-Hearth Table',
    accent: '#C9A26B',
    darkTint: 'from-[#1A1617] via-[#131112] to-[#0C0B0B]',
    lightTint: 'from-[#EFEAE8] via-[#E4DDDA] to-[#D9D0CC]',
  },
  'Short Eats & Bakery': {
    origin: 'Colombo Viennoiserie & Pantry',
    accent: '#D4AC6E',
    darkTint: 'from-[#1D1813] via-[#15120F] to-[#0E0C0A]',
    lightTint: 'from-[#F6EFE3] via-[#ECE1CF] to-[#E3D4BE]',
  },
  Beverages: {
    origin: 'Botanical Bar & Reserve Cellar',
    accent: '#C8B07C',
    darkTint: 'from-[#141718] via-[#101314] to-[#0A0C0D]',
    lightTint: 'from-[#ECEFE9] via-[#E0E5DE] to-[#D5DCD3]',
  },
  Desserts: {
    origin: 'Haute Patisserie Atelier',
    accent: '#D6B779',
    darkTint: 'from-[#1D1616] via-[#151111] to-[#0E0B0B]',
    lightTint: 'from-[#F4ECEA] via-[#EADEDD] to-[#E1D1CF]',
  },
};

function inferEditorialMotif(dish: MenuItem): EditorialMotif {
  const name = dish.name.toLowerCase();
  const id = dish.id.toLowerCase();

  if (dish.category === 'hot_drinks') {
    return name.includes('tea') ? 'tea' : 'coffee';
  }
  if (dish.category === 'cold_drinks') {
    return name.includes('coffee') || name.includes('brew') || name.includes('latte')
      ? 'coffee'
      : 'cocktail';
  }
  if (dish.category === 'fresh_juices') return 'juice';
  if (dish.category === 'mocktails' || dish.category === 'signature_beverages') return 'cocktail';
  if (dish.category === 'desserts') return 'dessert';
  if (dish.category === 'bakery') return 'pastry';
  if (dish.category === 'short_eats') {
    return name.includes('slider') || name.includes('burger') || name.includes('sandwich')
      ? 'steak'
      : 'pastry';
  }

  if (id.includes('pizza') || name.includes('pizza')) return 'pizza';
  if (id.includes('carbonara') || id.includes('lasagna') || name.includes('pasta') || name.includes('fettuccine') || name.includes('noodle') || name.includes('japchae')) {
    return 'pasta';
  }
  if (name.includes('dim sum') || name.includes('sashimi') || name.includes('sushi') || name.includes('donburi')) {
    return name.includes('dim sum') ? 'dimsum' : 'sushi';
  }
  if (name.includes('prawn') || name.includes('crab') || name.includes('salmon') || name.includes('sole') || name.includes('seafood') || name.includes('snapper')) {
    return 'seafood';
  }
  if (name.includes('taco') || name.includes('burrito') || name.includes('nachos') || name.includes('quesadilla') || name.includes('fajita')) {
    return 'taco';
  }
  if (name.includes('kebab') || name.includes('shawarma') || name.includes('tandoori') || name.includes('tikka') || name.includes('grill')) {
    return 'kebab';
  }
  if (name.includes('lamb') || name.includes('wagyu') || name.includes('burger') || name.includes('steak') || name.includes('bulgogi')) {
    return 'steak';
  }
  if (name.includes('kottu') || name.includes('fried rice') || name.includes('soup') || name.includes('tom yum') || name.includes('bibimbap') || name.includes('jjigae')) {
    return 'wok';
  }
  return 'curry';
}

export function getCatalogImageUrl(dishId: string): string {
  return DISH_PHOTO_REGISTRY[dishId]?.src ?? `editorial://${dishId}`;
}

export function getEditorialPlateSpec(dish: MenuItem): EditorialPlateSpec {
  const meta = CUISINE_HOUSE_META[dish.cuisine] ?? CUISINE_HOUSE_META.Continental;
  const words = dish.name.split(/\s+/).filter(Boolean);
  const monogram =
    words.length >= 2
      ? `${words[0][0] ?? 'L'}${words[1][0] ?? 'X'}`.toUpperCase()
      : (dish.name.slice(0, 2) || 'LX').toUpperCase();

  return {
    motif: inferEditorialMotif(dish),
    houseOrigin: meta.origin,
    accentHex: meta.accent,
    surfaceTintDark: meta.darkTint,
    surfaceTintLight: meta.lightTint,
    keyNotes: dish.ingredients.slice(0, 3),
    monogram,
  };
}

export function resolveDishVisual(dish: MenuItem): ResolvedDishVisual {
  const registered = DISH_PHOTO_REGISTRY[dish.id];
  if (registered) {
    return {
      kind: 'photo',
      src: registered.src,
      alt: registered.alt,
      objectPosition: registered.objectPosition ?? 'center center',
    };
  }

  // Allow bespoke admin-uploaded/selected unique custom photo URLs if not one of the legacy multi-dish collages
  const url = dish.imageUrl?.trim() ?? '';
  if (
    url &&
    !url.startsWith('editorial://') &&
    !LEGACY_SHARED_IMAGE_PATHS.has(url) &&
    !Object.values(DISH_PHOTO_REGISTRY).some((entry) => entry.src === url)
  ) {
    return {
      kind: 'photo',
      src: url,
      alt: dish.name,
      objectPosition: 'center center',
    };
  }

  return {
    kind: 'editorial',
    spec: getEditorialPlateSpec(dish),
  };
}

export const UNIQUE_DISH_PHOTO_COUNT = Object.keys(DISH_PHOTO_REGISTRY).length;
