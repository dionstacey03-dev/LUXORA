import type { CurrencyCode, LanguageCode, MenuCategory } from '../types/luxora.ts';
import { CURRENCY_RATES } from './menuCatalog.ts';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    tagline: string;
    heroSubtitle: string;
    exploreMenu: string;
    reserveTable: string;
    signatureIndicator: string;
    navHome: string;
    navMenu: string;
    navConcierge: string;
    navReserve: string;
    navAdmin: string;
    searchPlaceholder: string;
    addToCart: string;
    viewDetails: string;
    chefSpecial: string;
    todaysSpecial: string;
    bestSeller: string;
    allCuisines: string;
    categories: Record<MenuCategory | 'all', string>;
    conciergeTitle: string;
    conciergePromptPlaceholder: string;
    askConcierge: string;
    reserveHeading: string;
    cartHeading: string;
    checkoutAction: string;
    emptyCart: string;
    signIn: string;
    signOut: string;
  }
> = {
  en: {
    tagline: 'An Extraordinary Taste of Luxury.',
    heroSubtitle: 'Five-Star International Gastronomy & Artisanal Hospitality in Colombo',
    exploreMenu: 'Explore Menu',
    reserveTable: 'Reserve a Table',
    signatureIndicator: 'Five-Star Signature Dining · Open Daily 06:30 – 23:30',
    navHome: 'Home',
    navMenu: 'Menu',
    navConcierge: 'AI Concierge',
    navReserve: 'Reservations',
    navAdmin: 'Management',
    searchPlaceholder: 'Search dishes, ingredients, or cuisines...',
    addToCart: 'Add to Order',
    viewDetails: 'View Details',
    chefSpecial: "Chef's Signature",
    todaysSpecial: "Today's Special",
    bestSeller: 'Guest Favorite',
    allCuisines: 'All Cuisines',
    categories: {
      all: 'All Collections',
      food: 'International Dining',
      short_eats: 'Short Eats',
      bakery: 'Artisanal Bakery',
      hot_drinks: 'Hot Drinks',
      cold_drinks: 'Cold Drinks',
      fresh_juices: 'Fresh Juices',
      mocktails: 'Mocktails',
      signature_beverages: 'LUXORA Signatures',
      desserts: 'Desserts',
    },
    conciergeTitle: 'LUXORA Culinary Concierge',
    conciergePromptPlaceholder: 'Ask for spicy seafood, a 3-course dinner, or a meal under LKR 5,000...',
    askConcierge: 'Ask Concierge',
    reserveHeading: 'Reserve Your Table',
    cartHeading: 'Your Dining Order',
    checkoutAction: 'Confirm Order',
    emptyCart: 'Your dining selection is currently empty.',
    signIn: 'Guest Sign In',
    signOut: 'Sign Out',
  },
  si: {
    tagline: 'අසමසම සුඛෝපභෝගී රසාස්වාදයක්.',
    heroSubtitle: 'කොළඹ තරු පහේ ජාත්‍යන්තර ආහාර කලාව සහ ආගන්තුක සත්කාරය',
    exploreMenu: 'මෙනුව බලන්න',
    reserveTable: 'මේසයක් වෙන්කරන්න',
    signatureIndicator: 'තරු පහේ සුවිශේෂී භෝජනාගාරය · දිනපතා 06:30 – 23:30',
    navHome: 'මුල් පිටුව',
    navMenu: 'මෙනුව',
    navConcierge: 'AI සහායක',
    navReserve: 'වෙන්කිරීම්',
    navAdmin: 'පරිපාලනය',
    searchPlaceholder: 'ආහාර, අමුද්‍රව්‍ය හෝ වර්ග සොයන්න...',
    addToCart: 'ඇණවුමට එක් කරන්න',
    viewDetails: 'විස්තර බලන්න',
    chefSpecial: 'සූපවේදී විශේෂ',
    todaysSpecial: 'අද දවසේ විශේෂ',
    bestSeller: 'වැඩිම ඉල්ලුම',
    allCuisines: 'සියලුම ආහාර වර්ග',
    categories: {
      all: 'සියල්ල',
      food: 'ජාත්‍යන්තර ආහාර',
      short_eats: 'කෙටි ආහාර',
      bakery: 'බේකරි නිෂ්පාදන',
      hot_drinks: 'උණුසුම් පාන',
      cold_drinks: 'සිසිල් පාන',
      fresh_juices: 'නැවුම් පළතුරු යුෂ',
      mocktails: 'මොක්ටේල්',
      signature_beverages: 'LUXORA විශේෂ පාන',
      desserts: 'අතුරුපස',
    },
    conciergeTitle: 'LUXORA සූපශාස්ත්‍ර සහායක',
    conciergePromptPlaceholder: 'රසවත් මුහුදු ආහාර හෝ LKR 5,000 ට අඩු ආහාර වේලක් විමසන්න...',
    askConcierge: 'විමසන්න',
    reserveHeading: 'මේසයක් වෙන්කරවා ගන්න',
    cartHeading: 'ඔබේ ඇණවුම',
    checkoutAction: 'ඇණවුම තහවුරු කරන්න',
    emptyCart: 'ඔබේ ඇණවුම් ලැයිස්තුව හිස්ය.',
    signIn: 'පිවිසෙන්න',
    signOut: 'පිටවන්න',
  },
  ta: {
    tagline: 'ஆடம்பரத்தின் அசாதாரண சுவை.',
    heroSubtitle: 'கொழும்பில் ஐந்து நட்சத்திர சர்வதேச உணவு மற்றும் விருந்தோம்பல் அனுபவம்',
    exploreMenu: 'மெனுவை பார்க்க',
    reserveTable: 'மேசை முன்பதிவு',
    signatureIndicator: 'ஐந்து நட்சத்திர உணவகம் · தினமும் 06:30 – 23:30',
    navHome: 'முகப்பு',
    navMenu: 'மெனு',
    navConcierge: 'AI ஆலோசகர்',
    navReserve: 'முன்பதிவு',
    navAdmin: 'நிர்வாகம்',
    searchPlaceholder: 'உணவுகள் அல்லது சுவைகளை தேடுங்கள்...',
    addToCart: 'ஆர்டரில் சேர்க்க',
    viewDetails: 'விவரங்கள்',
    chefSpecial: 'சமையல்காரர் சிறப்பு',
    todaysSpecial: 'இன்றைய சிறப்பு',
    bestSeller: 'பிரபலமானவை',
    allCuisines: 'அனைத்து உணவுகளும்',
    categories: {
      all: 'அனைத்து பிரிவுகள்',
      food: 'சர்வதேச உணவுகள்',
      short_eats: 'சிற்றுண்டிகள்',
      bakery: 'பேக்கரி',
      hot_drinks: 'சூடான பானங்கள்',
      cold_drinks: 'குளிர்பானங்கள்',
      fresh_juices: 'பழச்சாறுகள்',
      mocktails: 'மாக்டெயில்கள்',
      signature_beverages: 'LUXORA சிறப்பு பானங்கள்',
      desserts: 'இனிப்புகள்',
    },
    conciergeTitle: 'LUXORA உணவு ஆலோசகர்',
    conciergePromptPlaceholder: 'காரமான கடல் உணவு அல்லது LKR 5,000 க்குள் உணவு பரிந்துரைக்கவும்...',
    askConcierge: 'கேளுங்கள்',
    reserveHeading: 'உங்கள் மேசையை முன்பதிவு செய்யுங்கள்',
    cartHeading: 'உங்கள் ஆர்டர்',
    checkoutAction: 'ஆர்டரை உறுதிப்படுத்தவும்',
    emptyCart: 'உங்கள் ஆர்டர் பட்டியல் காலியாக உள்ளது.',
    signIn: 'உள்நுழைய',
    signOut: 'வெளியேற',
  },
};

export function formatPrice(amountLkr: number, currency: CurrencyCode, lang: LanguageCode = 'en'): string {
  const { symbol, rate } = CURRENCY_RATES[currency] || CURRENCY_RATES.LKR;
  const converted = amountLkr * rate;
  const locale = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-LK' : 'en-US';
  if (currency === 'LKR') {
    return `${symbol}${Math.round(converted).toLocaleString(locale)}`;
  }
  return `${symbol}${converted.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
