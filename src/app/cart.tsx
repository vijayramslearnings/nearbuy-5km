import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';

export default function CartScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ note?: string; quickShopId?: string; photoUri?: string }>();
  const {
    session,
    shops,
    savedAddresses,
    cartShop,
    cartItems,
    cartSubtotal,
    updateCartQty,
    clearCart,
    placeOrder,
    isSubmittingOrder,
  } = useApp();

  const quickShop =
    !cartShop && typeof params.quickShopId === 'string'
      ? shops.find((s) => s.id === params.quickShopId) ?? null
      : null;

  const activeShop = cartShop || quickShop;
  const initialNote = typeof params.note === 'string' ? params.note : '';
  const photoUri = typeof params.photoUri === 'string' && params.photoUri ? params.photoUri : undefined;

  const [address, setAddress] = useState(
    session?.address || savedAddresses[0]?.address || 'Flat 3B, Shanthi Colony, Anna Nagar'
  );
  const [note, setNote] = useState(initialNote);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'UPI'>('UPI');

  const deliveryFee = activeShop?.deliveryFee || 0;
  const grandTotal = cartSubtotal + deliveryFee;
  const hasQuickList = note.trim().length > 0 || Boolean(photoUri);

  const handlePlaceOrder = async () => {
    const res = await placeOrder({
      paymentMethod,
      deliveryAddress: address,
      quickListNote: note,
      attachmentUri: photoUri,
      quickListShopId: activeShop?.id,
    });

    if (!res.ok) {
      Alert.alert('Could Not Place Order', res.error || 'Please review your cart.');
      return;
    }

    Alert.alert(
      'Order Confirmed!',
      `Order ${res.order?.id} sent to ${activeShop?.name}. Track live status in Orders.`,
      [
        {
          text: 'View Orders',
          onPress: () => router.replace('/(tabs)/orders'),
        },
      ]
    );
  };

  if (!activeShop || (cartItems.length === 0 && !hasQuickList)) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
            <Ionicons name="close" size={24} color={Palette.text} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Cart</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Ionicons name="cart-outline" size={44} color={Palette.subtext} />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>
            Add items or send a quick shopping list from any registered shop within 5 km.
          </Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.browseBtn}>
            <Text style={styles.browseBtnText}>Browse Nearby Shops</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Checkout</Text>
          <Text style={styles.topSub}>{activeShop.name}</Text>
        </View>
        {cartItems.length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {cartItems.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Items</Text>
            {cartItems.map(({ item, quantity }) => (
              <View key={item.id} style={styles.lineRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemUnit}>
                    {item.unit} • ₹{item.price}
                  </Text>
                </View>
                <View style={styles.stepper}>
                  <TouchableOpacity onPress={() => updateCartQty(item.id, -1)} style={styles.stepBtn}>
                    <Text style={styles.stepSign}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepQty}>{quantity}</Text>
                  <TouchableOpacity onPress={() => updateCartQty(item.id, 1)} style={styles.stepBtn}>
                    <Text style={styles.stepSign}>+</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.lineTotal}>₹{item.price * quantity}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.quickOrderBanner}>
            <Ionicons name="document-text-outline" size={20} color={Palette.orange} />
            <Text style={styles.quickOrderText}>
              Quick List / Prescription Order — the shop will confirm item prices before dispatch.
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Address</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {savedAddresses.map((sa) => (
              <TouchableOpacity
                key={sa.id}
                onPress={() => setAddress(sa.address)}
                style={[
                  styles.addrChip,
                  address === sa.address && styles.addrChipActive,
                ]}>
                <Text
                  style={[
                    styles.addrChipText,
                    address === sa.address && { color: Palette.orange },
                  ]}>
                  {sa.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Door No, Street, Landmark"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />

          <Text style={[styles.cardTitle, { marginTop: 6 }]}>Quick List / Note</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="e.g. Call at gate / include 1 pack curry leaves"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />

          {photoUri && (
            <View style={styles.photoRow}>
              <Image source={{ uri: photoUri }} style={styles.photoThumb} />
              <Text style={styles.photoLabel}>Attached list / prescription photo</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Method</Text>
          <View style={styles.payRow}>
            {(['UPI', 'COD'] as const).map((method) => (
              <TouchableOpacity
                key={method}
                onPress={() => setPaymentMethod(method)}
                style={[styles.payChip, paymentMethod === method && styles.payChipActive]}>
                <Text
                  style={[
                    styles.payText,
                    paymentMethod === method && { color: Palette.orange },
                  ]}>
                  {method === 'UPI' ? 'UPI (GPay / PhonePe)' : 'Cash on Delivery'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bill Summary</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Item Total</Text>
            <Text style={styles.billVal}>
              {cartSubtotal > 0 ? `₹${cartSubtotal}` : 'Shop will quote'}
            </Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery Fee</Text>
            <Text style={styles.billVal}>₹{deliveryFee}</Text>
          </View>
          <View style={[styles.billRow, styles.billTotalRow]}>
            <Text style={styles.billTotalLabel}>To Pay</Text>
            <Text style={styles.billTotalVal}>
              {cartSubtotal > 0 ? `₹${grandTotal}` : `₹${deliveryFee} + items`}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.payTotal}>
            {cartSubtotal > 0 ? `₹${grandTotal}` : 'Quick List'}
          </Text>
          <Text style={styles.payEta}>ETA ~{activeShop.etaMins} mins</Text>
        </View>
        <TouchableOpacity
          disabled={isSubmittingOrder}
          onPress={handlePlaceOrder}
          style={styles.placeBtn}>
          <Text style={styles.placeBtnText}>
            {isSubmittingOrder ? 'Placing...' : activeShop.isService ? 'Confirm Booking' : 'Place Order'}
          </Text>
        </TouchableOpacity>
      </View>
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
    paddingVertical: 11,
    backgroundColor: Palette.card,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  topTitle: { fontSize: 17, fontWeight: '800', color: Palette.text },
  topSub: { fontSize: 12, color: Palette.subtext },
  clearText: { fontSize: 13, fontWeight: '700', color: Palette.red },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: Palette.text, marginTop: 10 },
  emptySub: { fontSize: 13, color: Palette.subtext, textAlign: 'center', marginTop: 6 },
  browseBtn: {
    marginTop: 18,
    backgroundColor: Palette.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 11,
  },
  browseBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  container: { padding: 16, paddingBottom: 100 },
  quickOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.orangeSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  quickOrderText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#9A3412' },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 12,
  },
  cardTitle: { fontSize: 14, fontWeight: '800', color: Palette.text, marginBottom: 10 },
  addrChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: '#F9FAFB',
    marginRight: 8,
  },
  addrChipActive: { borderColor: Palette.orange, backgroundColor: Palette.orangeSoft },
  addrChipText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemName: { fontSize: 13, fontWeight: '700', color: Palette.text },
  itemUnit: { fontSize: 11, color: Palette.subtext },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.green,
    borderRadius: 8,
  },
  stepBtn: { paddingHorizontal: 9, paddingVertical: 5 },
  stepSign: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  stepQty: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', minWidth: 16, textAlign: 'center' },
  lineTotal: { fontSize: 13, fontWeight: '800', color: Palette.text, minWidth: 46, textAlign: 'right' },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Palette.text,
    marginBottom: 8,
  },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  photoThumb: { width: 44, height: 44, borderRadius: 8 },
  photoLabel: { fontSize: 12, fontWeight: '700', color: Palette.navy },
  payRow: { flexDirection: 'row', gap: 10 },
  payChip: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  payChipActive: { borderColor: Palette.orange, backgroundColor: Palette.orangeSoft },
  payText: { fontSize: 12, fontWeight: '800', color: Palette.text },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  billLabel: { fontSize: 13, color: Palette.subtext },
  billVal: { fontSize: 13, fontWeight: '700', color: Palette.text },
  billTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 8,
    marginTop: 4,
    marginBottom: 0,
  },
  billTotalLabel: { fontSize: 15, fontWeight: '800', color: Palette.text },
  billTotalVal: { fontSize: 16, fontWeight: '800', color: Palette.green },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Palette.card,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  payTotal: { fontSize: 18, fontWeight: '800', color: Palette.text },
  payEta: { fontSize: 11, fontWeight: '600', color: Palette.green },
  placeBtn: {
    backgroundColor: Palette.green,
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 12,
  },
  placeBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
