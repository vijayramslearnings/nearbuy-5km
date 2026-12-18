import * as Location from 'expo-location';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { I18N } from '@/constants/i18n';
import { INITIAL_ORDERS, INITIAL_SHOPS, MAX_RADIUS_KM, NEIGHBORHOODS } from '@/data/mockData';
import {
  AppLanguage,
  CartItem,
  CategoryId,
  Order,
  OrderStatus,
  SavedAddress,
  Shop,
  ShopItem,
  UserRole,
  UserSession,
} from '@/types/app';
import { getSmartRecommendedShops } from '@/utils/clientML';
import {
  calculateDistanceKm,
  deleteSecureValue,
  getSecureValue,
  normalizePhone,
  sanitizeText,
  saveSecureValue,
} from '@/utils/secureStorage';

const SESSION_KEY = 'nearbuy_secure_session_v1';
const LOGOUT_FLAG_KEY = 'nearbuy_logged_out_v1';
const PREFS_KEY_PREFIX = 'nearbuy_prefs_v1_';

const DEFAULT_DEMO_SESSION: UserSession = {
  id: 'cust-demo-1',
  name: 'Vijay Kumar',
  phone: '+91 98765 43210',
  role: 'customer',
  areaName: 'Anna Nagar, Chennai',
  address: 'Flat 3B, Shanthi Colony, Anna Nagar',
};

interface RegisterShopPayload {
  name: string;
  category: CategoryId;
  subType: string;
  address: string;
  landmark: string;
  phone: string;
  isRegistered: boolean;
  isService: boolean;
  deliveryFee: number;
  supportsQuickList: boolean;
  initialItemName?: string;
  initialItemPrice?: number;
  initialItemUnit?: string;
}

interface PlaceOrderPayload {
  paymentMethod: 'COD' | 'UPI';
  deliveryAddress: string;
  quickListNote?: string;
  attachmentUri?: string;
  quickListShopId?: string;
}

interface PersistedUserPrefs {
  favorites: string[];
  recentSearches: string[];
  savedAddresses: SavedAddress[];
  language: AppLanguage;
}

const DEFAULT_ADDRESSES: SavedAddress[] = [
  { id: 'addr-home', label: 'Home', address: 'Flat 3B, Shanthi Colony, Anna Nagar' },
  { id: 'addr-work', label: 'Work', address: '2nd Avenue Tech Hub, Anna Nagar East' },
];

interface AppContextValue {
  session: UserSession | null;
  isAuthReady: boolean;
  language: AppLanguage;
  strings: (typeof I18N)['en'];
  selectedArea: { id: string; name: string; lat: number; lng: number };
  isUsingGps: boolean;
  radiusKm: number;
  shops: Shop[];
  nearbyShops: Shop[];
  smartPicks: Shop[];
  orders: Order[];
  cartShop: Shop | null;
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  favoriteShopIds: string[];
  recentSearches: string[];
  savedAddresses: SavedAddress[];
  invitedShopIds: string[];
  isSubmittingOrder: boolean;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  setSelectedAreaId: (id: string) => void;
  detectDeviceGps: () => Promise<boolean>;
  setRadiusKm: (km: number) => void;
  loginUser: (payload: {
    name: string;
    phone: string;
    role: UserRole;
    areaName?: string;
    address?: string;
    ownedShopId?: string;
  }) => Promise<void>;
  logoutUser: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  toggleFavoriteShop: (shopId: string) => void;
  recordSearch: (term: string) => void;
  clearRecentSearches: () => void;
  addSavedAddress: (label: string, address: string) => void;
  selectActiveAddress: (address: string) => Promise<void>;
  addToCart: (shop: Shop, item: ShopItem, qty?: number) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  clearCart: () => void;
  placeOrder: (payload: PlaceOrderPayload) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  reorderPastOrder: (order: Order) => { ok: boolean; shopId?: string; error?: string };
  inviteShop: (shopId: string) => void;
  registerOwnerShop: (payload: RegisterShopPayload) => Promise<Shop>;
  toggleShopOpen: (shopId: string) => void;
  toggleShopDeliveryMode: (shopId: string) => void;
  addShopItem: (shopId: string, item: Omit<ShopItem, 'id'>) => void;
  toggleShopItemStock: (shopId: string, itemId: string) => void;
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [selectedArea, setSelectedArea] = useState(NEIGHBORHOODS[0]);
  const [isUsingGps, setIsUsingGps] = useState(false);
  const [radiusKm, setRadiusKmState] = useState<number>(MAX_RADIUS_KM);
  const [shops, setShops] = useState<Shop[]>(INITIAL_SHOPS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cartShopId, setCartShopId] = useState<string | null>('shop-1');
  const [cartItems, setCartItems] = useState<CartItem[]>([
    { item: INITIAL_SHOPS[0].items[0], quantity: 1 },
    { item: INITIAL_SHOPS[0].items[1], quantity: 1 },
  ]);
  const [favoriteShopIds, setFavoriteShopIds] = useState<string[]>(['shop-1', 'shop-6']);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(DEFAULT_ADDRESSES);
  const [invitedShopIds, setInvitedShopIds] = useState<string[]>([]);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const processedRequestIdsRef = useRef<Set<string>>(new Set());

  const loadUserPrefs = useCallback(async (userId: string) => {
    try {
      const raw = await getSecureValue(`${PREFS_KEY_PREFIX}${userId}`);
      if (!raw) {
        setFavoriteShopIds(['shop-1', 'shop-6']);
        setRecentSearches([]);
        setSavedAddresses(DEFAULT_ADDRESSES);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedUserPrefs>;
      if (Array.isArray(parsed.favorites)) setFavoriteShopIds(parsed.favorites);
      if (Array.isArray(parsed.recentSearches)) setRecentSearches(parsed.recentSearches);
      if (Array.isArray(parsed.savedAddresses) && parsed.savedAddresses.length > 0) {
        setSavedAddresses(parsed.savedAddresses);
      }
      if (parsed.language) setLanguageState(parsed.language);
    } catch {
      // Ignore malformed local prefs safely
    }
  }, []);

  const persistUserPrefs = useCallback(
    async (
      userId: string,
      overrides?: Partial<PersistedUserPrefs>
    ) => {
      const payload: PersistedUserPrefs = {
        favorites: overrides?.favorites ?? favoriteShopIds,
        recentSearches: overrides?.recentSearches ?? recentSearches,
        savedAddresses: overrides?.savedAddresses ?? savedAddresses,
        language: overrides?.language ?? language,
      };
      await saveSecureValue(`${PREFS_KEY_PREFIX}${userId}`, JSON.stringify(payload));
    },
    [favoriteShopIds, language, recentSearches, savedAddresses]
  );

  useEffect(() => {
    let mounted = true;
    Promise.all([getSecureValue(SESSION_KEY), getSecureValue(LOGOUT_FLAG_KEY)])
      .then(async ([raw, loggedOut]) => {
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw) as UserSession;
          if (parsed?.id && parsed?.role) {
            setSession(parsed);
            await loadUserPrefs(parsed.id);
            return;
          }
        }
        if (loggedOut !== '1') {
          setSession(DEFAULT_DEMO_SESSION);
          await loadUserPrefs(DEFAULT_DEMO_SESSION.id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsAuthReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [loadUserPrefs]);

  const persistSession = useCallback(async (next: UserSession | null) => {
    setSession(next);
    if (next) {
      await deleteSecureValue(LOGOUT_FLAG_KEY);
      await saveSecureValue(SESSION_KEY, JSON.stringify(next));
    } else {
      await saveSecureValue(LOGOUT_FLAG_KEY, '1');
      await deleteSecureValue(SESSION_KEY);
    }
  }, []);

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setLanguageState(lang);
      if (session) {
        await persistUserPrefs(session.id, { language: lang });
      }
    },
    [persistUserPrefs, session]
  );

  const setSelectedAreaId = useCallback((id: string) => {
    const found = NEIGHBORHOODS.find((n) => n.id === id);
    if (found) {
      setIsUsingGps(false);
      setSelectedArea(found);
      setShops(INITIAL_SHOPS);
    }
  }, []);

  const detectDeviceGps = useCallback(async (): Promise<boolean> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Needed',
          'Enable foreground location permission to find shops within 5 km around you.'
        );
        return false;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const userLat = pos.coords.latitude;
      const userLng = pos.coords.longitude;
      const baseLat = NEIGHBORHOODS[0].lat;
      const baseLng = NEIGHBORHOODS[0].lng;

      setIsUsingGps(true);
      setSelectedArea({
        id: 'gps',
        name: 'Current GPS Location',
        lat: userLat,
        lng: userLng,
      });

      // Keep local 5 km shops anchored cleanly around user's real GPS if outside Chennai
      const distFromChennai = calculateDistanceKm(userLat, userLng, baseLat, baseLng);
      if (distFromChennai > 15) {
        setShops((prev) =>
          prev.map((s) => {
            const dLat = s.lat - baseLat;
            const dLng = s.lng - baseLng;
            const nextLat = userLat + dLat;
            const nextLng = userLng + dLng;
            return {
              ...s,
              lat: nextLat,
              lng: nextLng,
              distanceKm:
                s.distanceKm > MAX_RADIUS_KM
                  ? s.distanceKm
                  : Math.max(0.25, calculateDistanceKm(userLat, userLng, nextLat, nextLng)),
            };
          })
        );
      }

      return true;
    } catch {
      Alert.alert('GPS Unavailable', 'Using your selected neighborhood for 5 km discovery.');
      return false;
    }
  }, []);

  const setRadiusKm = useCallback((km: number) => {
    const clamped = Math.max(1, Math.min(MAX_RADIUS_KM, km));
    setRadiusKmState(clamped);
  }, []);

  const loginUser = useCallback(
    async (payload: {
      name: string;
      phone: string;
      role: UserRole;
      areaName?: string;
      address?: string;
      ownedShopId?: string;
    }) => {
      const cleanPhone = normalizePhone(payload.phone);
      const cleanName = sanitizeText(payload.name, 60) || 'Guest User';
      const userId =
        payload.role === 'owner'
          ? `owner-${cleanPhone.slice(-6) || 'demo'}`
          : `cust-${cleanPhone.slice(-6) || 'demo'}`;

      setCartShopId(null);
      setCartItems([]);

      const nextSession: UserSession = {
        id: userId,
        name: cleanName,
        phone: cleanPhone,
        role: payload.role,
        areaName: payload.areaName || selectedArea.name,
        address: sanitizeText(payload.address || 'Flat 3B, Shanthi Colony, Anna Nagar', 140),
        ownedShopId: payload.ownedShopId,
      };
      await persistSession(nextSession);
      await loadUserPrefs(userId);
    },
    [loadUserPrefs, persistSession, selectedArea.name]
  );

  const logoutUser = useCallback(async () => {
    setCartShopId(null);
    setCartItems([]);
    await persistSession(null);
  }, [persistSession]);

  const switchRole = useCallback(
    async (role: UserRole) => {
      if (!session) return;
      const owned =
        role === 'owner'
          ? session.ownedShopId || shops.find((s) => s.ownerId === session.id)?.id || 'shop-1'
          : session.ownedShopId;
      await persistSession({
        ...session,
        role,
        ownedShopId: owned,
      });
    },
    [persistSession, session, shops]
  );

  const toggleFavoriteShop = useCallback(
    (shopId: string) => {
      setFavoriteShopIds((prev) => {
        const next = prev.includes(shopId)
          ? prev.filter((id) => id !== shopId)
          : [...prev, shopId];
        if (session) {
          persistUserPrefs(session.id, { favorites: next }).catch(() => {});
        }
        return next;
      });
    },
    [persistUserPrefs, session]
  );

  const recordSearch = useCallback(
    (term: string) => {
      const clean = sanitizeText(term, 40);
      if (clean.length < 2) return;
      setRecentSearches((prev) => {
        const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
          0,
          6
        );
        if (session) {
          persistUserPrefs(session.id, { recentSearches: next }).catch(() => {});
        }
        return next;
      });
    },
    [persistUserPrefs, session]
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    if (session) {
      persistUserPrefs(session.id, { recentSearches: [] }).catch(() => {});
    }
  }, [persistUserPrefs, session]);

  const addSavedAddress = useCallback(
    (label: string, address: string) => {
      const cleanLabel = sanitizeText(label, 25) || 'Other';
      const cleanAddr = sanitizeText(address, 140);
      if (cleanAddr.length < 4) return;
      setSavedAddresses((prev) => {
        const next = [{ id: `addr-${Date.now()}`, label: cleanLabel, address: cleanAddr }, ...prev];
        if (session) {
          persistUserPrefs(session.id, { savedAddresses: next }).catch(() => {});
        }
        return next;
      });
    },
    [persistUserPrefs, session]
  );

  const selectActiveAddress = useCallback(
    async (address: string) => {
      if (!session) return;
      await persistSession({
        ...session,
        address: sanitizeText(address, 140),
      });
    },
    [persistSession, session]
  );

  const nearbyShops = useMemo(() => {
    return shops
      .filter((s) => s.distanceKm <= radiusKm && s.distanceKm <= MAX_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [radiusKm, shops]);

  const smartPicks = useMemo(
    () => getSmartRecommendedShops(nearbyShops, orders, favoriteShopIds),
    [favoriteShopIds, nearbyShops, orders]
  );

  const cartShop = useMemo(() => {
    if (!cartShopId) return null;
    return shops.find((s) => s.id === cartShopId) ?? null;
  }, [cartShopId, shops]);

  const addToCart = useCallback(
    (shop: Shop, item: ShopItem, qty = 1) => {
      if (!shop.isRegistered) {
        Alert.alert('Walk-in Only', 'This shop is not registered for delivery. Use Directions instead.');
        return;
      }
      if (!shop.isOpen) {
        Alert.alert('Shop Closed', `${shop.name} is currently closed.`);
        return;
      }
      if (!item.inStock) {
        Alert.alert('Out of Stock', `${item.name} is currently out of stock.`);
        return;
      }

      if (cartShopId && cartShopId !== shop.id && cartItems.length > 0) {
        Alert.alert(
          'Replace cart items?',
          `Your cart has items from another shop. Clear it and add from ${shop.name}?`,
          [
            { text: 'Keep Existing', style: 'cancel' },
            {
              text: 'Replace Cart',
              style: 'destructive',
              onPress: () => {
                setCartShopId(shop.id);
                setCartItems([{ item, quantity: Math.max(1, qty) }]);
              },
            },
          ]
        );
        return;
      }

      setCartShopId(shop.id);
      setCartItems((prev) => {
        const existing = prev.find((ci) => ci.item.id === item.id);
        if (existing) {
          return prev.map((ci) =>
            ci.item.id === item.id ? { ...ci, quantity: ci.quantity + Math.max(1, qty) } : ci
          );
        }
        return [...prev, { item, quantity: Math.max(1, qty) }];
      });
    },
    [cartItems.length, cartShopId]
  );

  const updateCartQty = useCallback((itemId: string, delta: number) => {
    setCartItems((prev) => {
      const updated = prev
        .map((ci) => (ci.item.id === itemId ? { ...ci, quantity: ci.quantity + delta } : ci))
        .filter((ci) => ci.quantity > 0);
      if (updated.length === 0) {
        setCartShopId(null);
      }
      return updated;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setCartShopId(null);
  }, []);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, ci) => sum + ci.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, ci) => sum + ci.item.price * ci.quantity, 0),
    [cartItems]
  );

  const placeOrder = useCallback(
    async ({ paymentMethod, deliveryAddress, quickListNote, attachmentUri, quickListShopId }: PlaceOrderPayload) => {
      if (isSubmittingOrder) {
        return { ok: false, error: 'Order is already being processed.' };
      }
      if (!session) {
        return { ok: false, error: 'Please sign in to place an order.' };
      }

      const targetShop =
        cartShop || (quickListShopId ? shops.find((s) => s.id === quickListShopId) ?? null : null);

      if (!targetShop) {
        return { ok: false, error: 'Select a shop or add items to your cart first.' };
      }

      const cleanNote = sanitizeText(quickListNote || '', 300);
      if (cartItems.length === 0 && !cleanNote && !attachmentUri) {
        return { ok: false, error: 'Add items, type a quick list, or attach a list photo first.' };
      }

      const liveShop = shops.find((s) => s.id === targetShop.id);
      if (!liveShop || !liveShop.isOpen || !liveShop.isRegistered) {
        return { ok: false, error: 'This shop just closed or stopped delivery.' };
      }

      for (const ci of cartItems) {
        const liveItem = liveShop.items.find((i) => i.id === ci.item.id);
        if (!liveItem || !liveItem.inStock) {
          return { ok: false, error: `"${ci.item.name}" just went out of stock.` };
        }
      }

      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (processedRequestIdsRef.current.has(requestId)) {
        return { ok: false, error: 'Duplicate request blocked.' };
      }

      setIsSubmittingOrder(true);
      processedRequestIdsRef.current.add(requestId);

      try {
        const deliveryFee = liveShop.deliveryFee;
        const subtotal = cartItems.reduce((sum, ci) => sum + ci.item.price * ci.quantity, 0);
        const newOrder: Order = {
          id: `ORD-${Math.floor(5100 + Math.random() * 4800)}`,
          requestId,
          customerId: session.id,
          customerName: session.name,
          customerPhone: session.phone,
          deliveryAddress: sanitizeText(deliveryAddress, 180) || session.address,
          shopId: liveShop.id,
          shopName: liveShop.name,
          shopCategory: liveShop.category,
          isService: liveShop.isService,
          items: cartItems.map((ci) => ({
            itemId: ci.item.id,
            name: ci.item.name,
            unit: ci.item.unit,
            price: ci.item.price,
            quantity: ci.quantity,
          })),
          quickListNote: cleanNote || undefined,
          attachmentUri: attachmentUri || undefined,
          paymentMethod,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          status: 'placed',
          createdAt: 'Just now',
        };

        setOrders((prev) => [newOrder, ...prev]);
        setCartItems([]);
        setCartShopId(null);
        return { ok: true, order: newOrder };
      } finally {
        setIsSubmittingOrder(false);
      }
    },
    [cartItems, cartShop, isSubmittingOrder, session, shops]
  );

  const reorderPastOrder = useCallback(
    (order: Order) => {
      const targetShop = shops.find((s) => s.id === order.shopId);
      if (!targetShop || !targetShop.isRegistered || !targetShop.isOpen) {
        return { ok: false, error: 'Shop is currently unavailable for delivery.' };
      }
      const validCartItems: CartItem[] = [];
      for (const line of order.items) {
        const liveItem = targetShop.items.find((i) => i.id === line.itemId && i.inStock);
        if (liveItem) {
          validCartItems.push({ item: liveItem, quantity: line.quantity });
        }
      }
      if (validCartItems.length === 0) {
        return { ok: false, error: 'Items from that order are currently out of stock.' };
      }
      setCartShopId(targetShop.id);
      setCartItems(validCartItems);
      return { ok: true, shopId: targetShop.id };
    },
    [shops]
  );

  const inviteShop = useCallback((shopId: string) => {
    setInvitedShopIds((prev) => (prev.includes(shopId) ? prev : [...prev, shopId]));
  }, []);

  const registerOwnerShop = useCallback(
    async (payload: RegisterShopPayload) => {
      const ownerId = session?.id || `owner-${Date.now()}`;
      const newShopId = `shop-${Date.now()}`;
      const initialItems: ShopItem[] = payload.initialItemName
        ? [
            {
              id: `item-${Date.now()}`,
              name: sanitizeText(payload.initialItemName, 60),
              price: Math.max(1, Number(payload.initialItemPrice) || 50),
              unit: sanitizeText(payload.initialItemUnit || '1 unit', 30) || '1 unit',
              inStock: true,
              tag: 'New',
            },
          ]
        : [];

      const created: Shop = {
        id: newShopId,
        ownerId,
        name: sanitizeText(payload.name, 70),
        category: payload.category,
        subType: sanitizeText(payload.subType, 40) || 'Local Shop',
        isRegistered: payload.isRegistered,
        isService: payload.isService,
        isOpen: true,
        rating: 4.8,
        distanceKm: 0.35,
        etaMins: 15,
        deliveryFee: payload.isRegistered ? Math.max(0, payload.deliveryFee) : 0,
        minOrder: 50,
        address: sanitizeText(payload.address, 120),
        landmark: sanitizeText(payload.landmark, 80) || selectedArea.name,
        phone: normalizePhone(payload.phone),
        lat: selectedArea.lat + 0.002,
        lng: selectedArea.lng + 0.002,
        supportsQuickList: payload.supportsQuickList,
        items: initialItems,
      };

      setShops((prev) => [created, ...prev]);

      if (session) {
        await persistSession({
          ...session,
          role: 'owner',
          ownedShopId: newShopId,
        });
      }
      return created;
    },
    [persistSession, selectedArea, session]
  );

  const toggleShopOpen = useCallback((shopId: string) => {
    setShops((prev) => prev.map((s) => (s.id === shopId ? { ...s, isOpen: !s.isOpen } : s)));
  }, []);

  const toggleShopDeliveryMode = useCallback((shopId: string) => {
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, isRegistered: !s.isRegistered } : s))
    );
  }, []);

  const addShopItem = useCallback((shopId: string, item: Omit<ShopItem, 'id'>) => {
    const cleanItem: ShopItem = {
      ...item,
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: sanitizeText(item.name, 60),
      unit: sanitizeText(item.unit, 30) || '1 unit',
      price: Math.max(1, Number(item.price) || 10),
    };
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, items: [cleanItem, ...s.items] } : s))
    );
  }, []);

  const toggleShopItemStock = useCallback((shopId: string, itemId: string) => {
    setShops((prev) =>
      prev.map((s) =>
        s.id === shopId
          ? {
              ...s,
              items: s.items.map((it) => (it.id === itemId ? { ...it, inStock: !it.inStock } : it)),
            }
          : s
      )
    );
  }, []);

  const advanceOrderStatus = useCallback((orderId: string, nextStatus: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
  }, []);

  const value: AppContextValue = {
    session,
    isAuthReady,
    language,
    strings: I18N[language],
    selectedArea,
    isUsingGps,
    radiusKm,
    shops,
    nearbyShops,
    smartPicks,
    orders,
    cartShop,
    cartItems,
    cartCount,
    cartSubtotal,
    favoriteShopIds,
    recentSearches,
    savedAddresses,
    invitedShopIds,
    isSubmittingOrder,
    setLanguage,
    setSelectedAreaId,
    detectDeviceGps,
    setRadiusKm,
    loginUser,
    logoutUser,
    switchRole,
    toggleFavoriteShop,
    recordSearch,
    clearRecentSearches,
    addSavedAddress,
    selectActiveAddress,
    addToCart,
    updateCartQty,
    clearCart,
    placeOrder,
    reorderPastOrder,
    inviteShop,
    registerOwnerShop,
    toggleShopOpen,
    toggleShopDeliveryMode,
    addShopItem,
    toggleShopItemStock,
    advanceOrderStatus,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
