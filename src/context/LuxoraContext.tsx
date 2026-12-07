import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import { CANONICAL_MENU, DEFAULT_PROMOTIONS } from '../data/menuCatalog.ts';
import { sanitizeDietaryTags } from '../data/dietaryOptions.ts';
import { triggerHaptic } from '../lib/haptics.ts';
import type {
  CartItem,
  CurrencyCode,
  DietaryTag,
  DiningMode,
  DiningOrder,
  GuestFeedback,
  LanguageCode,
  MenuItem,
  OrderStatus,
  Promotion,
  Reservation,
  ReservationStatus,
  StaffMember,
  ThemeMode,
} from '../types/luxora.ts';

const BOOTSTRAPPED_ADMIN_EMAIL = 'dion.stacey03@gmail.com';

export type ActiveView = 'home' | 'menu' | 'concierge' | 'reservations' | 'orders' | 'admin';

interface LuxoraContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (v: boolean) => void;

  activeView: ActiveView;
  navigateTo: (view: ActiveView) => void;

  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  menuItems: MenuItem[];
  menuLoading: boolean;
  selectedDish: MenuItem | null;
  openDishDetail: (dish: MenuItem) => void;
  closeDishDetail: () => void;

  favorites: string[];
  toggleFavorite: (dishId: string) => void;
  recentlyViewed: string[];
  dietaryPrefs: DietaryTag[];
  toggleDietaryPref: (tag: DietaryTag) => void;
  clearDietaryPrefs: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;

  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (dish: MenuItem, quantity?: number, customization?: string, notes?: string) => void;
  updateCartQty: (dishId: string, quantity: number) => void;
  removeFromCart: (dishId: string) => void;
  clearCart: () => void;

  diningMode: DiningMode;
  setDiningMode: (mode: DiningMode) => void;
  tableNumber: string;
  setTableNumber: (table: string) => void;

  orders: DiningOrder[];
  ordersLoading: boolean;
  ordersLastSyncedAt: Date | null;
  reservations: Reservation[];
  feedbackList: GuestFeedback[];
  promotions: Promotion[];
  staffList: StaffMember[];

  submitOrder: (payload: Omit<DiningOrder, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  submitReservation: (payload: Omit<Reservation, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateReservationStatus: (reservationId: string, status: ReservationStatus) => Promise<void>;
  submitFeedback: (rating: number, comment: string, authorTitle?: string) => Promise<void>;

  // Admin actions
  upsertMenuItem: (item: MenuItem) => Promise<void>;
  deleteMenuItem: (itemId: string) => Promise<void>;
  upsertPromotion: (promo: Promotion) => Promise<void>;
  upsertStaffMember: (staff: StaffMember) => Promise<void>;
  deleteStaffMember: (staffId: string) => Promise<void>;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const LuxoraContext = createContext<LuxoraContextValue | null>(null);

const INITIAL_TESTIMONIALS: GuestFeedback[] = [
  {
    id: 'fb-seed-1',
    userId: 'seed',
    authorName: 'Anushka Wijesinghe',
    authorTitle: 'Hospitality Critic, Colombo Architectural Review',
    rating: 5,
    comment:
      'Before LUXORA, finding a Colombo dining room that balanced Jaffna lagoon crab authenticity with Japanese omakase precision felt rare. Last week our three-course dinner arrived tableside in 18 minutes with impeccable warmth.',
  },
  {
    id: 'fb-seed-2',
    userId: 'seed',
    authorName: 'Henrik Lindqvist',
    authorTitle: 'Managing Partner, Nordic Capital Group',
    rating: 5,
    comment:
      'The AI Concierge paired our A5 Wagyu Tenderloin with the Smoked Saffron Elixir effortlessly. Room service to Suite 1402 arrived piping hot with zero friction.',
  },
  {
    id: 'fb-seed-3',
    userId: 'seed',
    authorName: 'Priya Ramachandran',
    authorTitle: 'Executive Director, South Asia Art Foundation',
    rating: 5,
    comment:
      'Switching the digital menu into Tamil for my visiting parents made them feel immediately at home. The seven-curry platter and Kithul Watalappan were unforgettable.',
  },
];

export const LuxoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = localStorage.getItem('luxora-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('luxora-lang') : null;
    return saved === 'si' || saved === 'ta' ? saved : 'en';
  });

  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('luxora-currency') : null;
    return saved === 'USD' || saved === 'EUR' || saved === 'GBP' ? saved : 'LKR';
  });

  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<ActiveView>('home');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const [firestoreMenuOverrides, setFirestoreMenuOverrides] = useState<Map<string, MenuItem>>(new Map());
  const [deletedMenuIds, setDeletedMenuIds] = useState<Set<string>>(new Set());
  const [menuLoading, setMenuLoading] = useState<boolean>(true);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('luxora-favorites');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('luxora-recent');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [dietaryPrefs, setDietaryPrefs] = useState<DietaryTag[]>(() => {
    try {
      const raw = localStorage.getItem('luxora-dietary-prefs');
      return raw ? sanitizeDietaryTags(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  });
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('luxora-cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState<boolean>(false);

  const [diningMode, setDiningMode] = useState<DiningMode>('dine_in');
  const [tableNumber, setTableNumber] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('table') || '';
  });

  const [orders, setOrders] = useState<DiningOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [ordersLastSyncedAt, setOrdersLastSyncedAt] = useState<Date | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [feedbackList, setFeedbackList] = useState<GuestFeedback[]>(INITIAL_TESTIMONIALS);
  const [promotions, setPromotions] = useState<Promotion[]>(DEFAULT_PROMOTIONS);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Detect QR code ?table= parameter for instant Table Ordering mode
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get('table');
    if (t) {
      setDiningMode('table_ordering');
      setTableNumber(t);
    }
  }, []);

  // Sync theme to <html> class & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('luxora-theme', theme);
  }, [theme]);

  // Persist cart, favorites, recentlyViewed locally as immediate cache
  useEffect(() => {
    try {
      localStorage.setItem('luxora-cart', JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('luxora-favorites', JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem('luxora-recent', JSON.stringify(recentlyViewed));
    } catch {
      // ignore
    }
  }, [recentlyViewed]);

  useEffect(() => {
    try {
      localStorage.setItem('luxora-dietary-prefs', JSON.stringify(dietaryPrefs));
    } catch {
      // ignore
    }
  }, [dietaryPrefs]);

  const toggleTheme = useCallback(() => {
    triggerHaptic('soft', hapticsEnabled);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [hapticsEnabled]);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      triggerHaptic('soft', hapticsEnabled);
      setLanguageState(lang);
      localStorage.setItem('luxora-lang', lang);
    },
    [hapticsEnabled]
  );

  const setCurrency = useCallback(
    (curr: CurrencyCode) => {
      triggerHaptic('soft', hapticsEnabled);
      setCurrencyState(curr);
      localStorage.setItem('luxora-currency', curr);
    },
    [hapticsEnabled]
  );

  const navigateTo = useCallback(
    (view: ActiveView) => {
      triggerHaptic('soft', hapticsEnabled);
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [hapticsEnabled]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const isBootstrap =
          Boolean(firebaseUser.emailVerified) &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        if (isBootstrap) {
          setIsAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
            setIsAdmin(adminDoc.exists());
          } catch {
            setIsAdmin(false);
          }
        }

        // Sync or initialize user profile
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.favoriteDishIds)) setFavorites(data.favoriteDishIds);
            if (Array.isArray(data.recentlyViewedIds)) setRecentlyViewed(data.recentlyViewedIds);
            if (Array.isArray(data.dietaryPreferences)) {
              const cloudPrefs = sanitizeDietaryTags(data.dietaryPreferences);
              if (cloudPrefs.length > 0) {
                setDietaryPrefs(cloudPrefs);
              }
            }
          } else {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'LUXORA Guest',
              email: firebaseUser.email || 'guest@luxora.lk',
              preferredLanguage: language,
              preferredCurrency: currency,
              dietaryPreferences: dietaryPrefs,
              favoriteDishIds: favorites.slice(0, 50),
              recentlyViewedIds: recentlyViewed.slice(0, 20),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Profile sync skipped:', err);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public catalog overrides, promotions, and feedback on boot
  useEffect(() => {
    let active = true;
    async function loadPublicData() {
      try {
        const menuSnap = await getDocs(query(collection(db, 'menuItems'), limit(150)));
        if (!active) return;
        const map = new Map<string, MenuItem>();
        menuSnap.forEach((docSnap) => {
          const data = docSnap.data() as MenuItem;
          map.set(docSnap.id, data);
        });
        setFirestoreMenuOverrides(map);
      } catch (err) {
        console.warn('Menu override read skipped:', err);
      } finally {
        if (active) setMenuLoading(false);
      }

      try {
        const promoSnap = await getDocs(query(collection(db, 'promotions'), limit(30)));
        if (!active) return;
        if (!promoSnap.empty) {
          const loadedPromos: Promotion[] = [];
          promoSnap.forEach((d) => loadedPromos.push({ ...(d.data() as Promotion), id: d.id }));
          setPromotions(loadedPromos);
        }
      } catch (err) {
        console.warn('Promotions read skipped:', err);
      }

      try {
        const fbSnap = await getDocs(query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(20)));
        if (!active) return;
        if (!fbSnap.empty) {
          const loadedFb: GuestFeedback[] = [];
          fbSnap.forEach((d) => loadedFb.push({ ...(d.data() as GuestFeedback), id: d.id }));
          setFeedbackList([...loadedFb, ...INITIAL_TESTIMONIALS]);
        }
      } catch (err) {
        console.warn('Feedback read skipped:', err);
      }
    }
    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  // Live sync Orders & Reservations once authenticated (strictly gated on authReady && user)
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setOrdersLoading(false);
      setOrdersLastSyncedAt(null);
      setReservations([]);
      setStaffList([]);
      return;
    }

    setOrdersLoading(true);

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))
      : query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const rows: DiningOrder[] = [];
        snap.forEach((d) => rows.push({ ...(d.data() as DiningOrder), id: d.id }));
        setOrders(rows);
        setOrdersLoading(false);
        setOrdersLastSyncedAt(new Date());
      },
      (err) => {
        setOrdersLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    const resQuery = isAdmin
      ? query(collection(db, 'reservations'), orderBy('createdAt', 'desc'), limit(100))
      : query(collection(db, 'reservations'), where('userId', '==', user.uid), limit(50));

    const unsubRes = onSnapshot(
      resQuery,
      (snap) => {
        const rows: Reservation[] = [];
        snap.forEach((d) => rows.push({ ...(d.data() as Reservation), id: d.id }));
        setReservations(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'reservations');
      }
    );

    let unsubStaff: (() => void) | undefined;
    if (isAdmin) {
      unsubStaff = onSnapshot(
        query(collection(db, 'staff'), limit(50)),
        (snap) => {
          const rows: StaffMember[] = [];
          snap.forEach((d) => rows.push({ ...(d.data() as StaffMember), id: d.id }));
          setStaffList(rows);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'staff');
        }
      );
    }

    return () => {
      unsubOrders();
      unsubRes();
      if (unsubStaff) unsubStaff();
    };
  }, [authReady, user, isAdmin]);

  const menuItems = useMemo(() => {
    const merged = new Map<string, MenuItem>();
    for (const item of CANONICAL_MENU) {
      if (!deletedMenuIds.has(item.id)) {
        merged.set(item.id, item);
      }
    }
    firestoreMenuOverrides.forEach((item, id) => {
      if (!deletedMenuIds.has(id)) {
        merged.set(id, item);
      }
    });
    return Array.from(merged.values());
  }, [firestoreMenuOverrides, deletedMenuIds]);

  const signInWithGoogle = useCallback(async () => {
    triggerHaptic('tap', hapticsEnabled);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      triggerHaptic('confirm', hapticsEnabled);
      showToast('Signed in to LUXORA Hospitality.');
    } catch (err) {
      console.error('Sign in failed:', err);
      showToast('Sign-in was cancelled or blocked by popup settings.');
    }
  }, [hapticsEnabled, showToast]);

  const logout = useCallback(async () => {
    triggerHaptic('soft', hapticsEnabled);
    await signOut(auth);
    showToast('Signed out gracefully.');
  }, [hapticsEnabled, showToast]);

  const syncProfileList = useCallback(
    async (patch: Partial<{ favoriteDishIds: string[]; recentlyViewedIds: string[]; dietaryPreferences: DietaryTag[] }>) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Profile update skipped:', err);
      }
    },
    [user]
  );

  const openDishDetail = useCallback(
    (dish: MenuItem) => {
      triggerHaptic('soft', hapticsEnabled);
      setSelectedDish(dish);
      setRecentlyViewed((prev) => {
        const next = [dish.id, ...prev.filter((id) => id !== dish.id)].slice(0, 12);
        syncProfileList({ recentlyViewedIds: next });
        return next;
      });
    },
    [hapticsEnabled, syncProfileList]
  );

  const closeDishDetail = useCallback(() => {
    setSelectedDish(null);
  }, []);

  const toggleFavorite = useCallback(
    (dishId: string) => {
      triggerHaptic('tap', hapticsEnabled);
      setFavorites((prev) => {
        const exists = prev.includes(dishId);
        const next = exists ? prev.filter((id) => id !== dishId) : [dishId, ...prev].slice(0, 50);
        syncProfileList({ favoriteDishIds: next });
        showToast(exists ? 'Removed from your favorites' : 'Saved to your favorites');
        return next;
      });
    },
    [hapticsEnabled, syncProfileList, showToast]
  );

  const toggleDietaryPref = useCallback(
    (tag: DietaryTag) => {
      triggerHaptic('soft', hapticsEnabled);
      setDietaryPrefs((prev) => {
        const exists = prev.includes(tag);
        const next = exists ? prev.filter((t) => t !== tag) : [...prev, tag];
        syncProfileList({ dietaryPreferences: next });
        showToast(
          exists
            ? `Removed ${tag} restriction`
            : `Menu filtered for ${tag}`
        );
        return next;
      });
    },
    [hapticsEnabled, syncProfileList, showToast]
  );

  const clearDietaryPrefs = useCallback(() => {
    triggerHaptic('soft', hapticsEnabled);
    setDietaryPrefs([]);
    syncProfileList({ dietaryPreferences: [] });
    showToast('Cleared all dietary restrictions');
  }, [hapticsEnabled, syncProfileList, showToast]);

  const addToCart = useCallback(
    (dish: MenuItem, quantity = 1, customization?: string, notes?: string) => {
      if (!dish.available) {
        showToast('This selection is currently unavailable.');
        return;
      }
      triggerHaptic('tap', hapticsEnabled);
      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (c) => c.dish.id === dish.id && (c.customization || '') === (customization || '')
        );
        if (existingIdx >= 0) {
          const clone = [...prev];
          clone[existingIdx] = {
            ...clone[existingIdx],
            quantity: Math.min(25, clone[existingIdx].quantity + quantity),
            notes: notes || clone[existingIdx].notes,
          };
          return clone;
        }
        return [...prev, { dish, quantity, customization, notes }];
      });
      showToast(`Added ${dish.name} to your order`);
    },
    [hapticsEnabled, showToast]
  );

  const updateCartQty = useCallback(
    (dishId: string, quantity: number) => {
      triggerHaptic('soft', hapticsEnabled);
      if (quantity <= 0) {
        setCart((prev) => prev.filter((c) => c.dish.id !== dishId));
        return;
      }
      setCart((prev) =>
        prev.map((c) => (c.dish.id === dishId ? { ...c, quantity: Math.min(25, quantity) } : c))
      );
    },
    [hapticsEnabled]
  );

  const removeFromCart = useCallback(
    (dishId: string) => {
      triggerHaptic('tap', hapticsEnabled);
      setCart((prev) => prev.filter((c) => c.dish.id !== dishId));
    },
    [hapticsEnabled]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const submitOrder = useCallback(
    async (payload: Omit<DiningOrder, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Please sign in to place an order.');
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const path = `orders/${orderId}`;
      try {
        await setDoc(doc(db, 'orders', orderId), {
          ...payload,
          userId: user.uid,
          status: 'received',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('confirm', hapticsEnabled);
        clearCart();
        return orderId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, hapticsEnabled, clearCart]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const path = `orders/${orderId}`;
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('tap', hapticsEnabled);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [hapticsEnabled]
  );

  const submitReservation = useCallback(
    async (payload: Omit<Reservation, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Please sign in to request a reservation.');
      const resId = `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const path = `reservations/${resId}`;
      try {
        const batch = writeBatch(db);
        const nowTs = serverTimestamp();

        batch.set(doc(db, 'reservations', resId), {
          ...payload,
          userId: user.uid,
          status: 'pending',
          createdAt: nowTs,
          updatedAt: nowTs,
        });

        batch.set(doc(db, 'floorOccupancy', resId), {
          reservationId: resId,
          userId: user.uid,
          date: payload.date,
          timeSlot: payload.timeSlot,
          seatingPreference: payload.seatingPreference,
          guestsCount: payload.guestsCount,
          status: 'pending',
          createdAt: nowTs,
          updatedAt: nowTs,
        });

        await batch.commit();
        triggerHaptic('confirm', hapticsEnabled);
        return resId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, hapticsEnabled]
  );

  const updateReservationStatus = useCallback(
    async (reservationId: string, status: ReservationStatus) => {
      const path = `reservations/${reservationId}`;
      try {
        await updateDoc(doc(db, 'reservations', reservationId), {
          status,
          updatedAt: serverTimestamp(),
        });

        try {
          const occRef = doc(db, 'floorOccupancy', reservationId);
          const occSnap = await getDoc(occRef);
          if (occSnap.exists()) {
            await updateDoc(occRef, {
              status,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (syncErr) {
          console.warn('Floor occupancy status sync skipped:', syncErr);
        }

        triggerHaptic('tap', hapticsEnabled);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [hapticsEnabled]
  );

  const submitFeedback = useCallback(
    async (rating: number, comment: string, authorTitle?: string) => {
      if (!user) throw new Error('Please sign in to share feedback.');
      const fbId = `fb_${Date.now()}`;
      const path = `feedback/${fbId}`;
      try {
        const entry = {
          userId: user.uid,
          authorName: user.displayName || 'Distinguished Guest',
          ...(authorTitle ? { authorTitle } : {}),
          rating,
          comment,
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'feedback', fbId), entry);
        setFeedbackList((prev) => [
          { id: fbId, userId: user.uid, authorName: entry.authorName, authorTitle, rating, comment },
          ...prev,
        ]);
        triggerHaptic('confirm', hapticsEnabled);
        showToast('Thank you for sharing your dining impression.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, hapticsEnabled, showToast]
  );

  const upsertMenuItem = useCallback(
    async (item: MenuItem) => {
      const path = `menuItems/${item.id}`;
      try {
        await setDoc(doc(db, 'menuItems', item.id), {
          ...item,
          updatedAt: serverTimestamp(),
        });
        setFirestoreMenuOverrides((prev) => {
          const next = new Map(prev);
          next.set(item.id, item);
          return next;
        });
        triggerHaptic('confirm', hapticsEnabled);
        showToast(`Saved "${item.name}" to catalog.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [hapticsEnabled, showToast]
  );

  const deleteMenuItem = useCallback(
    async (itemId: string) => {
      const path = `menuItems/${itemId}`;
      try {
        await deleteDoc(doc(db, 'menuItems', itemId));
        setDeletedMenuIds((prev) => new Set(prev).add(itemId));
        setFirestoreMenuOverrides((prev) => {
          const next = new Map(prev);
          next.delete(itemId);
          return next;
        });
        triggerHaptic('tap', hapticsEnabled);
        showToast('Removed dish from active catalog.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [hapticsEnabled, showToast]
  );

  const upsertPromotion = useCallback(
    async (promo: Promotion) => {
      const path = `promotions/${promo.id}`;
      try {
        await setDoc(doc(db, 'promotions', promo.id), {
          code: promo.code,
          title: promo.title,
          description: promo.description || '',
          discountPercent: promo.discountPercent,
          minOrderLkr: promo.minOrderLkr,
          active: promo.active,
          updatedAt: serverTimestamp(),
        });
        setPromotions((prev) => {
          const exists = prev.some((p) => p.id === promo.id);
          return exists ? prev.map((p) => (p.id === promo.id ? promo : p)) : [promo, ...prev];
        });
        triggerHaptic('confirm', hapticsEnabled);
        showToast(`Promotion "${promo.code}" saved.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [hapticsEnabled, showToast]
  );

  const upsertStaffMember = useCallback(
    async (staff: StaffMember) => {
      const path = `staff/${staff.id}`;
      try {
        await setDoc(doc(db, 'staff', staff.id), {
          name: staff.name,
          email: staff.email,
          role: staff.role,
          shift: staff.shift,
          active: staff.active,
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('confirm', hapticsEnabled);
        showToast(`Updated staff profile for ${staff.name}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [hapticsEnabled, showToast]
  );

  const deleteStaffMember = useCallback(
    async (staffId: string) => {
      const path = `staff/${staffId}`;
      try {
        await deleteDoc(doc(db, 'staff', staffId));
        triggerHaptic('tap', hapticsEnabled);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [hapticsEnabled]
  );

  const value: LuxoraContextValue = {
    theme,
    toggleTheme,
    language,
    setLanguage,
    currency,
    setCurrency,
    hapticsEnabled,
    setHapticsEnabled,
    activeView,
    navigateTo,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    logout,
    menuItems,
    menuLoading,
    selectedDish,
    openDishDetail,
    closeDishDetail,
    favorites,
    toggleFavorite,
    recentlyViewed,
    dietaryPrefs,
    toggleDietaryPref,
    clearDietaryPrefs,
    settingsOpen,
    setSettingsOpen,
    cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    diningMode,
    setDiningMode,
    tableNumber,
    setTableNumber,
    orders,
    ordersLoading,
    ordersLastSyncedAt,
    reservations,
    feedbackList,
    promotions,
    staffList,
    submitOrder,
    updateOrderStatus,
    submitReservation,
    updateReservationStatus,
    submitFeedback,
    upsertMenuItem,
    deleteMenuItem,
    upsertPromotion,
    upsertStaffMember,
    deleteStaffMember,
    toastMessage,
    showToast,
  };

  return <LuxoraContext.Provider value={value}>{children}</LuxoraContext.Provider>;
};

export function useLuxora() {
  const ctx = useContext(LuxoraContext);
  if (!ctx) throw new Error('useLuxora must be used inside LuxoraProvider');
  return ctx;
}
