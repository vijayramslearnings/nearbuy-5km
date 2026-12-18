import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';
import { OrderStatus } from '@/types/app';

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'packing', label: 'Packing' },
  { key: 'out_for_delivery', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
];

export default function OrdersScreen() {
  const router = useRouter();
  const { orders, reorderPastOrder, advanceOrderStatus } = useApp();

  const nextStatusFor = (status: OrderStatus): OrderStatus | null => {
    const idx = STEPS.findIndex((s) => s.key === status);
    if (idx === -1 || idx >= STEPS.length - 1) return null;
    return STEPS[idx + 1].key;
  };

  const handleReorder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const res = reorderPastOrder(order);
    if (!res.ok) {
      Alert.alert('Cannot Reorder', res.error || 'Please try again.');
      return;
    }
    router.push('/cart');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Your Orders & Bookings</Text>
        <Text style={styles.sub}>Track live deliveries and technician visits within 5 km</Text>

        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={34} color={Palette.subtext} />
            <Text style={styles.emptyTitle}>No orders placed yet</Text>
            <Text style={styles.emptySub}>
              Browse groceries, medical shops, hotels or plumbers within 5 km to place your first order.
            </Text>
          </View>
        ) : (
          orders.map((order) => {
            const activeIndex = STEPS.findIndex((s) => s.key === order.status);
            const isCancelled = order.status === 'cancelled';

            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.topRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.shopName}>{order.shopName}</Text>
                    <Text style={styles.orderMeta}>
                      {order.id} • {order.createdAt} • {order.paymentMethod}
                    </Text>
                  </View>
                  <Text style={styles.total}>₹{order.total}</Text>
                </View>

                {order.items.map((line) => (
                  <Text key={line.itemId} style={styles.itemLine}>
                    {line.quantity} × {line.name} ({line.unit})
                  </Text>
                ))}

                {order.quickListNote ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteTitle}>Quick List / Note:</Text>
                    <Text style={styles.noteText}>{order.quickListNote}</Text>
                  </View>
                ) : null}

                {order.attachmentUri ? (
                  <View style={styles.photoTag}>
                    <Ionicons name="image-outline" size={14} color={Palette.navy} />
                    <Text style={styles.photoTagText}>List / Prescription photo attached</Text>
                  </View>
                ) : null}

                {isCancelled ? (
                  <View style={styles.cancelledBanner}>
                    <Text style={styles.cancelledText}>Order Cancelled</Text>
                  </View>
                ) : (
                  <View style={styles.stepper}>
                    {STEPS.map((step, idx) => {
                      const done = activeIndex >= idx;
                      return (
                        <View key={step.key} style={styles.stepCol}>
                          <View
                            style={[
                              styles.stepDot,
                              done && { backgroundColor: Palette.green, borderColor: Palette.green },
                            ]}>
                            {done && <Ionicons name="checkmark" size={10} color="#FFFFFF" />}
                          </View>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.stepLabel,
                              done && { color: Palette.green, fontWeight: '800' },
                            ]}>
                            {step.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <View style={styles.footerRow}>
                  <Text numberOfLines={1} style={styles.address}>
                    To: {order.deliveryAddress}
                  </Text>
                  {(() => {
                    const next = !isCancelled ? nextStatusFor(order.status) : null;
                    return next ? (
                      <TouchableOpacity
                        onPress={() => advanceOrderStatus(order.id, next)}
                        style={styles.simBtn}>
                        <Text style={styles.simText}>Next Step</Text>
                      </TouchableOpacity>
                    ) : null;
                  })()}
                  {order.items.length > 0 && (
                    <TouchableOpacity
                      onPress={() => handleReorder(order.id)}
                      style={styles.reorderBtn}>
                      <Text style={styles.reorderText}>Reorder</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  container: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '800', color: Palette.text },
  sub: { fontSize: 12, color: Palette.subtext, marginTop: 2, marginBottom: 16 },
  emptyCard: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: Palette.text, marginTop: 10 },
  emptySub: { fontSize: 12, color: Palette.subtext, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  shopName: { fontSize: 15, fontWeight: '800', color: Palette.text },
  orderMeta: { fontSize: 11, color: Palette.subtext, marginTop: 2 },
  total: { fontSize: 16, fontWeight: '800', color: Palette.text },
  itemLine: { fontSize: 13, color: Palette.text, marginTop: 2 },
  noteBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  noteTitle: { fontSize: 11, fontWeight: '800', color: Palette.amberText },
  noteText: { fontSize: 12, color: Palette.text, marginTop: 2 },
  photoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  photoTagText: { fontSize: 11, fontWeight: '700', color: Palette.navy },
  cancelledBanner: {
    backgroundColor: Palette.redSoft,
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  cancelledText: { fontSize: 12, fontWeight: '800', color: Palette.red },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  stepCol: { alignItems: 'center', flex: 1 },
  stepDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { fontSize: 10, color: Palette.subtext, marginTop: 4 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    gap: 10,
  },
  address: { flex: 1, fontSize: 11, color: Palette.subtext },
  reorderBtn: {
    backgroundColor: Palette.orangeSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  reorderText: { fontSize: 12, fontWeight: '800', color: Palette.orange },
  simBtn: {
    backgroundColor: Palette.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  simText: { fontSize: 11, fontWeight: '800', color: Palette.green },
});
