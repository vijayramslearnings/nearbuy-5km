import { AppLanguage } from '@/types/app';

interface Dictionary {
  withinPrefix: string;
  searchPlaceholder: string;
  nearbyTitle: string;
  smartPicksTitle: string;
  allFilter: string;
  deliveryOnly: string;
  directionsOnly: string;
  openNow: string;
  favoritesOnly: string;
  orderNow: string;
  bookService: string;
  walkInOnly: string;
  getDirections: string;
  homeTab: string;
  mapTab: string;
  ordersTab: string;
  shopModeTab: string;
}

export const I18N: Record<AppLanguage, Dictionary> = {
  en: {
    withinPrefix: 'Within',
    searchPlaceholder: 'Search groceries, medical, plumber...',
    nearbyTitle: 'Nearby Within',
    smartPicksTitle: 'Smart Picks For This Hour',
    allFilter: 'All',
    deliveryOnly: 'Delivery Only',
    directionsOnly: 'Directions Only',
    openNow: 'Open Now',
    favoritesOnly: 'Favorites',
    orderNow: 'Order Now • Delivery',
    bookService: 'Book Service',
    walkInOnly: 'Walk-in • Directions Only',
    getDirections: 'Get Directions',
    homeTab: 'Home',
    mapTab: 'Map (5 km)',
    ordersTab: 'Orders',
    shopModeTab: 'Shop Mode',
  },
  ta: {
    withinPrefix: 'சுற்றளவு',
    searchPlaceholder: '"குழாய் ஒழுகுது", "மருந்து", "மளிகை" என தேடவும்...',
    nearbyTitle: 'அருகிலுள்ள கடைகள்',
    smartPicksTitle: 'இப்போதைய பரிந்துரைகள்',
    allFilter: 'அனைத்தும்',
    deliveryOnly: 'டெலிவரி மட்டும்',
    directionsOnly: 'வழிகாட்டல் மட்டும்',
    openNow: 'திறந்துள்ளது',
    favoritesOnly: 'பிடித்தவை',
    orderNow: 'ஆர்டர் • டெலிவரி',
    bookService: 'சேவை முன்பதிவு',
    walkInOnly: 'நேரில் மட்டும்',
    getDirections: 'வழி காட்டு',
    homeTab: 'முகப்பு',
    mapTab: 'வரைபடம் (5 km)',
    ordersTab: 'ஆர்டர்கள்',
    shopModeTab: 'கடை முறை',
  },
  hi: {
    withinPrefix: 'दायरा',
    searchPlaceholder: '"नल लीक", "दवा", "किराना", "सब्जी" खोजें...',
    nearbyTitle: 'नज़दीकी दुकानें',
    smartPicksTitle: 'इस समय की स्मार्ट पसंद',
    allFilter: 'सभी',
    deliveryOnly: 'केवल डिलीवरी',
    directionsOnly: 'केवल रास्ता',
    openNow: 'अभी खुला है',
    favoritesOnly: 'पसंदीदा',
    orderNow: 'ऑर्डर करें • डिलीवरी',
    bookService: 'सर्विस बुक करें',
    walkInOnly: 'दुकान पर जाएं',
    getDirections: 'रास्ता देखें',
    homeTab: 'होम',
    mapTab: 'मैप (5 km)',
    ordersTab: 'ऑर्डर',
    shopModeTab: 'दुकान मोड',
  },
};

export const LANGUAGE_LABELS: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
];
