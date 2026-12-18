import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingCartBar } from '@/components/FloatingCartBar';
import { ShopCard } from '@/components/ShopCard';
import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';
import { CATEGORIES } from '@/data/mockData';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { nearbyShops, radiusKm, cartCount } = useApp();

  const [modeFilter, setModeFilter] = useState<'all' | 'delivery' | 'directions'>('all');
  const [grocerySubFilter, setGrocerySubFilter] = useState<'all' | 'superstore' | 'petty'>('all');

  const category = CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];

  const list = useMemo(() => {
    return nearbyShops.filter((shop) => {
      if (shop.category !== category.id) return false;
      if (modeFilter === 'delivery' && !shop.isRegistered) return false;
      if (modeFilter === 'directions' && shop.isRegistered) return false;
      if (category.id === 'groceries' && grocerySubFilter !== 'all') {
        const lower = shop.subType.toLowerCase();
        if (grocerySubFilter === 'petty' && !lower.includes('petty')) return false;
        if (grocerySubFilter === 'superstore' && lower.includes('petty')) return false;
      }
      return true;
    });
  }, [category.id, grocerySubFilter, modeFilter, nearbyShops]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{category.title}</Text>
          <Text style={styles.sub}>
            {category.subtitle ? `${category.subtitle} • ` : ''}Within {radiusKm} km
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, cartCount > 0 && { paddingBottom: 92 }]}
        showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {(
            [
              { key: 'all', label: `All (${radiusKm} km)` },
              { key: 'delivery', label: category.isService ? 'Bookable' : 'Delivery Only' },
              { key: 'directions', label: 'Directions Only' },
            ] as const
          ).map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setModeFilter(f.key)}
              style={[styles.chip, modeFilter === f.key && styles.chipActive]}>
              <Text style={[styles.chipText, modeFilter === f.key && { color: '#FFFFFF' }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {category.id === 'groceries' && (
          <View style={styles.subFilterRow}>
            {(
              [
                { key: 'all', label: 'All Groceries' },
                { key: 'superstore', label: 'Superstores' },
                { key: 'petty', label: 'Petty Shops' },
              ] as const
            ).map((sf) => (
              <TouchableOpacity
                key={sf.key}
                onPress={() => setGrocerySubFilter(sf.key)}
                style={[styles.subChip, grocerySubFilter === sf.key && styles.subChipActive]}>
                <Text
                  style={[
                    styles.subChipText,
                    grocerySubFilter === sf.key && { color: Palette.green },
                  ]}>
                  {sf.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {list.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No {category.title.toLowerCase()} found</Text>
            <Text style={styles.emptySub}>Try switching the filter above or expanding up to 5 km.</Text>
          </View>
        ) : (
          list.map((shop) => (
            <ShopCard
              key={shop.id}
              shop={shop}
              onPress={() => router.push(`/shop/${shop.id}`)}
            />
          ))
        )}
      </ScrollView>

      <FloatingCartBar bottomOffset={12} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Palette.card,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '800', color: Palette.text },
  sub: { fontSize: 12, color: Palette.subtext },
  container: { padding: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: Palette.orange, borderColor: Palette.orange },
  chipText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  subFilterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  subChipActive: { borderColor: Palette.green, backgroundColor: Palette.greenSoft },
  subChipText: { fontSize: 12, fontWeight: '700', color: Palette.subtext },
  emptyBox: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: Palette.text },
  emptySub: { fontSize: 12, color: Palette.subtext, marginTop: 4, textAlign: 'center' },
});
