import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingCartBar } from '@/components/FloatingCartBar';
import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';
import { formatDistance, openGoogleMapsDirections } from '@/utils/secureStorage';

export default function MapRadiusScreen() {
  const router = useRouter();
  const { selectedArea, radiusKm, setRadiusKm, nearbyShops, cartCount } = useApp();
  const [selectedPinId, setSelectedPinId] = useState<string | null>(nearbyShops[0]?.id ?? null);

  const selectedShop = nearbyShops.find((s) => s.id === selectedPinId) || nearbyShops[0];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.container, cartCount > 0 && { paddingBottom: 92 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>5 km Surroundings Map</Text>
            <Text style={styles.sub}>{selectedArea.name} • Live pin overview</Text>
          </View>
          <View style={styles.legendWrap}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Palette.green }]} />
              <Text style={styles.legendText}>Order</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Palette.navy }]} />
              <Text style={styles.legendText}>Directions</Text>
            </View>
          </View>
        </View>

        {/* Radius Selector */}
        <View style={styles.radiusRow}>
          {[1, 3, 5].map((km) => (
            <TouchableOpacity
              key={km}
              onPress={() => setRadiusKm(km)}
              style={[styles.radiusPill, radiusKm === km && styles.radiusPillActive]}>
              <Text style={[styles.radiusPillText, radiusKm === km && { color: '#FFFFFF' }]}>
                {km} km
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Radar Visual Box */}
        <View style={styles.radarCard}>
          <View style={styles.ringOuter}>
            <View style={styles.ringMid}>
              <View style={styles.centerPin}>
                <Ionicons name="person" size={14} color="#FFFFFF" />
              </View>
            </View>
          </View>
          <Text style={styles.radarLabel}>
            Showing {nearbyShops.length} shops & services within {radiusKm} km
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pinStrip}>
            {nearbyShops.map((shop) => {
              const active = selectedShop?.id === shop.id;
              return (
                <TouchableOpacity
                  key={shop.id}
                  onPress={() => setSelectedPinId(shop.id)}
                  style={[
                    styles.pinChip,
                    active && { borderColor: Palette.orange, backgroundColor: Palette.orangeSoft },
                  ]}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: shop.isRegistered ? Palette.green : Palette.navy },
                    ]}
                  />
                  <Text numberOfLines={1} style={styles.pinName}>
                    {shop.name}
                  </Text>
                  <Text style={styles.pinDist}>{formatDistance(shop.distanceKm)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Highlighted Pin Detail Card */}
        {selectedShop && (
          <View style={styles.selectedCard}>
            <View style={styles.selectedTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.selectedTitle}>{selectedShop.name}</Text>
                <Text style={styles.selectedMeta}>
                  {selectedShop.subType} • {formatDistance(selectedShop.distanceKm)} •{' '}
                  {selectedShop.address}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: selectedShop.isRegistered
                      ? Palette.greenSoft
                      : Palette.amberBg,
                  },
                ]}>
                <Text
                  style={[
                    styles.statusText,
                    { color: selectedShop.isRegistered ? Palette.green : Palette.amberText },
                  ]}>
                  {selectedShop.isRegistered ? 'Registered' : 'Walk-in Only'}
                </Text>
              </View>
            </View>

            <View style={styles.selectedBtns}>
              <TouchableOpacity
                onPress={() => router.push(`/shop/${selectedShop.id}`)}
                style={[styles.btnPrimary, { backgroundColor: Palette.orange }]}>
                <Text style={styles.btnText}>
                  {selectedShop.isRegistered ? 'Open Shop & Order' : 'View Details'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  openGoogleMapsDirections(selectedShop.lat, selectedShop.lng, selectedShop.name)
                }
                style={[styles.btnPrimary, { backgroundColor: Palette.navy }]}>
                <Ionicons name="navigate" size={14} color="#FFFFFF" />
                <Text style={styles.btnText}>Directions</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <FloatingCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  container: { padding: 16, paddingBottom: 24 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: '800', color: Palette.text },
  sub: { fontSize: 12, color: Palette.subtext, marginTop: 2 },
  legendWrap: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 11, fontWeight: '700', color: Palette.text },
  dot: { width: 9, height: 9, borderRadius: 5 },
  radiusRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  radiusPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
  },
  radiusPillActive: { backgroundColor: Palette.green, borderColor: Palette.green },
  radiusPillText: { fontSize: 13, fontWeight: '800', color: Palette.text },
  radarCard: {
    backgroundColor: Palette.card,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 14,
  },
  ringOuter: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    borderColor: '#C6ECD7',
    backgroundColor: '#F2FBF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringMid: {
    width: 105,
    height: 105,
    borderRadius: 53,
    borderWidth: 1.5,
    borderColor: '#98DDB8',
    backgroundColor: '#E5F7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Palette.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarLabel: { fontSize: 12, fontWeight: '700', color: Palette.subtext, marginTop: 12 },
  pinStrip: { marginTop: 14, width: '100%' },
  pinChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    maxWidth: 200,
  },
  pinName: { fontSize: 12, fontWeight: '700', color: Palette.text, maxWidth: 115 },
  pinDist: { fontSize: 11, fontWeight: '700', color: Palette.subtext },
  selectedCard: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  selectedTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  selectedTitle: { fontSize: 16, fontWeight: '800', color: Palette.text },
  selectedMeta: { fontSize: 12, color: Palette.subtext, marginTop: 4 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '800' },
  selectedBtns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
