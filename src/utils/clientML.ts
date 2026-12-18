import { CategoryId, Order, Shop, ShopItem } from '@/types/app';

/**
 * Lightweight on-device NLP intent vocabulary mapping everyday "common man"
 * problems, regional terms, and common misspellings to the 8 categories.
 */
const INTENT_KEYWORDS: Record<CategoryId, string[]> = {
  groceries: [
    'grocery', 'groceries', 'kirana', 'petty', 'superstore', 'rice', 'ponni',
    'oil', 'milk', 'sugar', 'salt', 'dal', 'egg', 'soap', 'bread', 'atta',
    'provision', 'general', 'biscuit', 'tea', 'coffee powder', 'matchbox',
  ],
  vegetables: [
    'vegetable', 'vegetables', 'veggie', 'tomato', 'thakkali', 'onion', 'vengayam',
    'potato', 'coriander', 'greens', 'keerai', 'fresh', 'carrot', 'spinach', 'market',
  ],
  medical: [
    'medical', 'pharmacy', 'chemist', 'medicine', 'tablet', 'pill', 'fever',
    'headache', 'cold', 'cough', 'paracetamol', 'ors', 'bandage', 'dettol',
    'thermometer', 'prescription', 'pain', 'syrup', 'clinic',
  ],
  hotels: [
    'hotel', 'hotels', 'food', 'tiffin', 'dosa', 'idli', 'meals', 'lunch',
    'dinner', 'breakfast', 'coffee', 'mess', 'restaurant', 'hungry', 'biryani',
  ],
  plumbers: [
    'plumber', 'plumbers', 'plumbing', 'tap', 'leak', 'leaking', 'pipe', 'sink',
    'drain', 'blocked', 'flush', 'bathroom', 'water', 'motor', 'tank',
  ],
  electrician: [
    'electrician', 'electric', 'power', 'wire', 'switch', 'fan', 'light',
    'bulb', 'mcb', 'fuse', 'inverter', 'spark', 'short circuit', 'socket',
  ],
  cleaners: [
    'cleaner', 'cleaners', 'cleaning', 'clean', 'wash', 'tank clean', 'bathroom clean',
    'chimney', 'maid', 'deep clean', 'dust', 'sanitization', 'degrease',
  ],
  hardware: [
    'hardware', 'pvc', 'paint', 'lock', 'padlock', 'screw', 'nail', 'hammer',
    'tape', 'mseal', 'glue', 'timber', 'plywood', 'drill', 'tools',
  ],
};

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function fuzzyWordMatch(token: string, target: string): boolean {
  if (target.includes(token) || token.includes(target)) return true;
  if (token.length < 4 || target.length < 4) return false;
  const maxDist = token.length >= 7 ? 2 : 1;
  return levenshtein(token, target) <= maxDist;
}

export interface DetectedIntent {
  category: CategoryId;
  confidence: number;
  matchedTerm: string;
}

/**
 * Classifies a natural-language user search query on-device without a server call.
 */
export function detectSearchIntent(rawQuery: string): DetectedIntent | null {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 3) return null;

  const tokens = query.split(/\s+/).filter(Boolean);
  let best: DetectedIntent | null = null;

  (Object.keys(INTENT_KEYWORDS) as CategoryId[]).forEach((category) => {
    const keywords = INTENT_KEYWORDS[category];
    for (const kw of keywords) {
      if (query.includes(kw)) {
        const score = kw.length >= 6 ? 0.96 : 0.88;
        if (!best || score > best.confidence) {
          best = { category, confidence: score, matchedTerm: kw };
        }
        continue;
      }
      for (const tok of tokens) {
        if (fuzzyWordMatch(tok, kw)) {
          const score = 0.78;
          if (!best || score > best.confidence) {
            best = { category, confidence: score, matchedTerm: kw };
          }
        }
      }
    }
  });

  return best;
}

/**
 * Scores whether a shop matches a user query via exact match, fuzzy match, or intent match.
 */
export function scoreShopMatch(shop: Shop, rawQuery: string, intent: DetectedIntent | null): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  let score = 0;
  const name = shop.name.toLowerCase();
  const subType = shop.subType.toLowerCase();

  if (name.includes(q) || subType.includes(q)) score += 100;

  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  for (const tok of tokens) {
    if (name.includes(tok) || subType.includes(tok)) {
      score += 45;
    } else if (
      name.split(/\s+/).some((w) => fuzzyWordMatch(tok, w)) ||
      subType.split(/\s+/).some((w) => fuzzyWordMatch(tok, w))
    ) {
      score += 25;
    }
  }

  for (const item of shop.items) {
    const itemName = item.name.toLowerCase();
    if (itemName.includes(q)) score += 70;
    for (const tok of tokens) {
      if (itemName.includes(tok) || itemName.split(/\s+/).some((w) => fuzzyWordMatch(tok, w))) {
        score += 35;
      }
    }
  }

  if (intent && shop.category === intent.category) {
    score += 40;
  }

  return score;
}

/**
 * On-device contextual ranking using time of day, local order history, favorites, and proximity.
 */
export function getSmartRecommendedShops(
  nearbyShops: Shop[],
  orders: Order[],
  favoriteIds: string[],
  hour = new Date().getHours()
): Shop[] {
  const orderCounts = new Map<string, number>();
  for (const ord of orders) {
    orderCounts.set(ord.shopId, (orderCounts.get(ord.shopId) || 0) + 1);
  }

  const timeBoost = (cat: CategoryId): number => {
    if (hour >= 6 && hour < 11) {
      if (cat === 'vegetables' || cat === 'groceries' || cat === 'hotels') return 22;
    } else if (hour >= 11 && hour < 16) {
      if (cat === 'hotels' || cat === 'plumbers' || cat === 'electrician' || cat === 'cleaners') return 20;
    } else if (hour >= 16 && hour < 22) {
      if (cat === 'groceries' || cat === 'hotels' || cat === 'medical') return 22;
    } else {
      if (cat === 'medical' || cat === 'hotels') return 28;
    }
    return 8;
  };

  return [...nearbyShops]
    .filter((s) => s.isOpen)
    .map((shop) => {
      let score = timeBoost(shop.category);
      score += shop.rating * 6;
      score += (5 - Math.min(5, shop.distanceKm)) * 5;
      if (shop.isRegistered) score += 10;
      if (favoriteIds.includes(shop.id)) score += 18;
      score += (orderCounts.get(shop.id) || 0) * 14;
      return { shop, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.shop);
}

/**
 * Parses a quick shopping list string ("2 milk, 1 kg sugar, paracetamol") into
 * matching in-stock shop catalog items so users can auto-add them in 1 tap.
 */
export function matchQuickListToCatalog(
  rawText: string,
  catalog: ShopItem[]
): { item: ShopItem; quantity: number }[] {
  const lines = rawText
    .split(/[\n,;]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length >= 2);

  const matched: { item: ShopItem; quantity: number }[] = [];
  const seenIds = new Set<string>();

  for (const line of lines) {
    const qtyMatch = line.match(/^(\d+)\s+/);
    const quantity = qtyMatch ? Math.max(1, Math.min(10, Number(qtyMatch[1]))) : 1;
    const cleanPhrase = line.replace(/^\d+\s*(kg|g|ml|l|pcs|pack)?\s*/i, '').trim();
    const words = cleanPhrase.split(/\s+/).filter((w) => w.length >= 3);

    let bestItem: ShopItem | null = null;
    let bestHits = 0;

    for (const item of catalog) {
      if (!item.inStock) continue;
      const itemLower = item.name.toLowerCase();
      let hits = 0;
      if (itemLower.includes(cleanPhrase) && cleanPhrase.length >= 3) hits += 3;
      for (const w of words) {
        if (itemLower.includes(w) || itemLower.split(/\s+/).some((iw) => fuzzyWordMatch(w, iw))) {
          hits += 1;
        }
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestItem = item;
      }
    }

    if (bestItem && !seenIds.has(bestItem.id)) {
      seenIds.add(bestItem.id);
      matched.push({ item: bestItem, quantity });
    }
  }

  return matched;
}

export const SAMPLE_VOICE_QUERIES = [
  'tap leaking in bathroom',
  'fever tablet paracetamol',
  'petty shop sugar and milk',
  'fresh tomato and onion',
  'switch spark electrician',
];
