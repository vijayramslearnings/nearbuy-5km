import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';

export function FloatingCartBar({ bottomOffset = 10 }: { bottomOffset?: number }) {
  const router = useRouter();
  const { cartShop, cartCount, cartSubtotal } = useApp();

  if (!cartShop || cartCount === 0) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => router.push('/cart')}
      style={[styles.bar, { bottom: bottomOffset }]}>
      <Text style={styles.title}>
        {cartCount} {cartCount === 1 ? 'Item' : 'Items'} • ₹{cartSubtotal}
      </Text>
      <View style={styles.right}>
        <Text style={styles.cta}>View Cart</Text>
        <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: Palette.orange,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cta: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
