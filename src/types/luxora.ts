export type LanguageCode = 'en' | 'si' | 'ta';
export type CurrencyCode = 'LKR' | 'USD' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark';

export type MenuCategory =
  | 'food'
  | 'short_eats'
  | 'bakery'
  | 'hot_drinks'
  | 'cold_drinks'
  | 'fresh_juices'
  | 'mocktails'
  | 'signature_beverages'
  | 'desserts';

export type CuisineType =
  | 'Sri Lankan'
  | 'Italian'
  | 'Chinese'
  | 'Japanese'
  | 'Indian'
  | 'Thai'
  | 'Continental'
  | 'Middle Eastern'
  | 'Mexican'
  | 'Korean'
  | 'Short Eats & Bakery'
  | 'Beverages'
  | 'Desserts';

export type SpiceLevel = 'none' | 'mild' | 'medium' | 'hot' | 'fiery';

export type DietaryTag = 'Vegetarian' | 'Vegan' | 'Gluten-Free' | 'Halal' | 'Seafood' | 'Dairy-Free';

export interface DishNutrition {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  servingLabel: string;
}

export interface MenuItem {
  id: string;
  name: string;
  cuisine: CuisineType;
  category: MenuCategory;
  description: string;
  priceLkr: number;
  imageUrl: string;
  ingredients: string[];
  dietary: DietaryTag[];
  allergens: string[];
  spiceLevel: SpiceLevel;
  prepTimeMinutes: number;
  available: boolean;
  isChefSpecial?: boolean;
  isBestSeller?: boolean;
  isSeasonal?: boolean;
  isTodaysSpecial?: boolean;
  popularityScore: number;
  pairingSuggestionId?: string;
  nutrition?: DishNutrition;
}

export interface CartItem {
  dish: MenuItem;
  quantity: number;
  customization?: string;
  notes?: string;
}

export type DiningMode = 'dine_in' | 'room_service' | 'takeaway' | 'table_ordering';
export type OrderStatus =
  | 'received'
  | 'confirmed'
  | 'preparing'
  | 'plating'
  | 'delivering'
  | 'ready'
  | 'served'
  | 'cancelled';
export type PaymentMethod = 'room_charge' | 'card_at_table' | 'pay_at_counter';

export interface OrderItemPayload {
  dishId: string;
  name: string;
  quantity: number;
  unitPriceLkr: number;
  lineTotalLkr: number;
  customization?: string;
  notes?: string;
}

export interface DiningOrder {
  id: string;
  userId: string;
  guestName: string;
  diningMode: DiningMode;
  tableNumber?: string;
  roomNumber?: string;
  deliveryInstructions?: string;
  specialInstructions?: string;
  items: OrderItemPayload[];
  subtotalLkr: number;
  serviceChargeLkr: number;
  taxLkr: number;
  discountLkr: number;
  totalLkr: number;
  discountCode?: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SeatingPreference =
  | 'main_dining'
  | 'skyline_terrace'
  | 'window_gallery'
  | 'quiet_corner'
  | 'private_chef_table'
  | 'wine_cellar_alcove';

export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled';

export interface FloorOccupancy {
  reservationId: string;
  userId: string;
  date: string;
  timeSlot: string;
  seatingPreference: SeatingPreference;
  guestsCount: number;
  status: ReservationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Reservation {
  id: string;
  userId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  date: string;
  timeSlot: string;
  guestsCount: number;
  seatingPreference: SeatingPreference;
  occasion?: string;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuestFeedback {
  id: string;
  userId: string;
  authorName: string;
  authorTitle?: string;
  rating: number;
  comment: string;
  dishId?: string;
  createdAt?: unknown;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountPercent: number;
  minOrderLkr: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'executive_chef' | 'sous_chef' | 'sommelier' | 'maitre_d' | 'concierge' | 'manager';
  shift: 'morning' | 'evening' | 'late_night';
  active: boolean;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email: string;
  preferredLanguage: LanguageCode;
  preferredCurrency: CurrencyCode;
  dietaryPreferences: DietaryTag[];
  favoriteDishIds: string[];
  recentlyViewedIds: string[];
}

export interface ConciergeRecommendation {
  dishId: string;
  reason: string;
}

export interface ConciergeResponse {
  greeting: string;
  message: string;
  recommendations: ConciergeRecommendation[];
  pairingNote?: string;
  fallbackUsed?: boolean;
}

export interface SommelierPairingResponse {
  wineName: string;
  varietalAndRegion: string;
  flavorProfileMatch: string;
  tastingNotes: string[];
  servingTemperature: string;
  zeroProofAlternative?: {
    dishId?: string;
    name: string;
    note: string;
  };
}
