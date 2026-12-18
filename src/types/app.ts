export type CategoryId =
  | 'groceries'
  | 'vegetables'
  | 'medical'
  | 'hotels'
  | 'plumbers'
  | 'electrician'
  | 'cleaners'
  | 'hardware';

export type UserRole = 'customer' | 'owner';

export type AppLanguage = 'en' | 'ta' | 'hi';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'packing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface CategoryMeta {
  id: CategoryId;
  title: string;
  subtitle?: string;
  icon: string;
  bgColor: string;
  accentColor: string;
  isService: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  unit: string;
  price: number;
  inStock: boolean;
  tag?: string;
}

export interface Shop {
  id: string;
  ownerId?: string;
  name: string;
  category: CategoryId;
  subType: string; // e.g., 'Superstore', 'Petty Shop', '24x7 Pharmacy', 'Veg & Tiffin Hotel'
  isRegistered: boolean; // true = Order/Book in app; false = Directions Only
  isService: boolean;
  isOpen: boolean;
  rating: number;
  distanceKm: number; // Strictly filtered <= 5 km in discovery
  etaMins: number;
  deliveryFee: number;
  minOrder: number;
  address: string;
  landmark: string;
  phone?: string;
  lat: number;
  lng: number;
  supportsQuickList?: boolean; // Ideal for small petty shops & prescriptions
  items: ShopItem[];
}

export interface CartItem {
  item: ShopItem;
  quantity: number;
}

export interface SavedAddress {
  id: string;
  label: string; // e.g. 'Home', 'Work', 'Parents'
  address: string;
}

export interface Order {
  id: string;
  requestId: string; // Client idempotency key to prevent duplicate orders
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  shopId: string;
  shopName: string;
  shopCategory: CategoryId;
  isService: boolean;
  items: { itemId: string; name: string; unit: string; price: number; quantity: number }[];
  quickListNote?: string;
  attachmentUri?: string;
  paymentMethod: 'COD' | 'UPI';
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface UserSession {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  areaName: string;
  address: string;
  ownedShopId?: string;
}
