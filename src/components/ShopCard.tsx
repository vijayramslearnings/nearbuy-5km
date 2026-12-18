import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Palette } from '@/constants/palette';
import { getShopThumbnail } from '@/constants/shopImages';
import { useApp } from '@/context/AppContext';
import { CATEGORIES } from '@/data/mockData';
import { Shop } from '@/types/app';
import { formatDistance, openGoogleMapsDirections } from '@/utils/secureStorage';

interface ShopCardProps {
  shop: Shop;
  onPress: () => void;
}

export function ShopCard({ shop, onPress }: ShopCardProps) {
  const { favoriteShopIds, toggleFavoriteShop, strings } = useApp();
  const isFav = favoriteShopIds.includes(shop.id);

  const categoryMeta = CATEGORIES.find((c) => c.id === shop.category);
  const thumbSource = getShopThumbnail(shop.id, shop.subType, shop.category);

  const categoryLabel =
    shop.category === 'groceries' && shop.subType.toLowerCase().includes('petty')
      ? 'Groceries (Petty Shop)'
      : shop.category === 'plumbers'
        ? 'Plumber'
        : categoryMeta?.title || shop.category;

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      <View style={[styles.thumbWrap, { backgroundColor: categoryMeta?.bgColor || Palette.bg }]}>
        {thumbSource ? (
          <Image source={thumbSource} style={styles.thumbImg} resizeMode="cover" />
        ) : (
          <View style={styles.thumbFallback}>
            <Ionicons
              name={(categoryMeta?.icon as keyof typeof Ionicons.glyphMap) || 'storefront-outline'}
              size={28}
              color={categoryMeta?.accentColor || Palette.orange}
            />
            <Text
              numberOfLines={1}
              style={[styles.thumbSub, { color: categoryMeta?.accentColor || Palette.text }]}>
              {shop.subType}
            </Text>
          </View>
        )}

        <TouchableOpacity
          hitSlop={6}
          onPress={() => toggleFavoriteShop(shop.id)}
          style={styles.favBadge}>
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={13}
            color={isFav ? Palette.red : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text numberOfLines={1} style={styles.title}>
            {shop.name}
          </Text>
          {shop.isRegistered && !shop.isService && (
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>{shop.rating.toFixed(1)} ★</Text>
            </View>
          )}
        </View>

        <Text numberOfLines={1} style={styles.meta}>
          {categoryLabel} • {formatDistance(shop.distanceKm)} •{' '}
          {shop.isRegistered
            ? shop.isService
              ? shop.isOpen
                ? 'Available'
                : 'Unavailable'
              : `${shop.etaMins} mins`
            : shop.isOpen
              ? 'Open'
              : 'Closed'}
        </Text>

        <View style={styles.actionsRow}>
          {shop.isRegistered ? (
            shop.isService ? (
              <>
                <View style={{ flex: 1 }} />
                <TouchableOpacity
                  onPress={onPress}
                  style={[styles.ctaBtn, { backgroundColor: Palette.green }]}>
                  <Text style={styles.ctaText}>Book Visit</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={[styles.modeChip, { backgroundColor: Palette.green }]}>
                  <Text style={[styles.modeChipText, { color: '#FFFFFF' }]}>
                    {strings.orderNow}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onPress}
                  style={[styles.ctaBtn, { backgroundColor: Palette.orange }]}>
                  <Text style={styles.ctaText}>+ View Items</Text>
                </TouchableOpacity>
              </>
            )
          ) : (
            <>
              <View style={[styles.modeChip, { backgroundColor: '#926D44' }]}>
                <Text style={[styles.modeChipText, { color: '#FFFFFF' }]}>
                  {strings.walkInOnly}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => openGoogleMapsDirections(shop.lat, shop.lng, shop.name)}
                style={[styles.ctaBtn, { backgroundColor: '#1E3A5F' }]}>
                <Ionicons name="navigate" size={12} color="#FFFFFF" />
                <Text style={styles.ctaText}>{strings.getDirections}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 10,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#ECEEF2',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 11,
  },
  thumbWrap: {
    width: 78,
    height: 78,
    borderRadius: 11,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  thumbSub: {
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  favBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  title: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: Palette.text,
  },
  ratingBadge: {
    backgroundColor: Palette.green,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  meta: {
    fontSize: 12,
    color: Palette.subtext,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    gap: 6,
  },
  modeChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    flexShrink: 1,
  },
  modeChipText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
