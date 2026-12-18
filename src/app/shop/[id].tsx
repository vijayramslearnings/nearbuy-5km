import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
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

import { FloatingCartBar } from '@/components/FloatingCartBar';
import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';
import { matchQuickListToCatalog } from '@/utils/clientML';
import {
  callPhoneNumber,
  formatDistance,
  openGoogleMapsDirections,
  sanitizeText,
  shareShopLocation,
} from '@/utils/secureStorage';

export default function ShopDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    shops,
    cartShop,
    cartItems,
    cartCount,
    addToCart,
    updateCartQty,
    favoriteShopIds,
    toggleFavoriteShop,
    invitedShopIds,
    inviteShop,
  } = useApp();

  const [quickListText, setQuickListText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('Within 1 Hour');

  const VISIT_SLOTS = ['Within 1 Hour', 'Today 4–6 PM', 'Tomorrow 9–11 AM'];

  const shop = shops.find((s) => s.id === id);

  if (!shop) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.title}>Shop not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isFav = favoriteShopIds.includes(shop.id);
  const alreadyInvited = invitedShopIds.includes(shop.id);

  const getQtyInCart = (itemId: string) => {
    if (cartShop?.id !== shop.id) return 0;
    return cartItems.find((ci) => ci.item.id === itemId)?.quantity || 0;
  };

  const handleAutoMatchList = () => {
    const clean = sanitizeText(quickListText, 280);
    if (clean.length < 2) {
      Alert.alert('Type Items First', 'Example: "2 milk, 1 sugar, rice"');
      return;
    }
    const matches = matchQuickListToCatalog(clean, shop.items);
    if (matches.length === 0) {
      Alert.alert(
        'No Exact Catalog Match',
        'No problem! Tap "Checkout with List" to send your written note directly to the shop.'
      );
      return;
    }
    for (const m of matches) {
      addToCart(shop, m.item, m.quantity);
    }
    Alert.alert(
      'Smart Match Added',
      `Added ${matches.length} matching item(s) from ${shop.name} to your cart.`
    );
  };

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Allow photo library access to attach a shopping list.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setPhotoUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Photo Picker Unavailable', 'Could not open image picker on this device.');
    }
  };

  const handleCheckoutWithList = () => {
    const clean = sanitizeText(quickListText, 280);
    if (clean.length < 3 && !photoUri) {
      Alert.alert('Add List or Photo', 'Type your shopping list or attach a photo first.');
      return;
    }
    if (cartShop && cartShop.id !== shop.id && cartItems.length > 0) {
      Alert.alert('Cart Has Another Shop', 'Clear your existing cart before ordering from here.');
      return;
    }
    router.push({
      pathname: '/cart',
      params: {
        note: clean,
        quickShopId: shop.id,
        photoUri: photoUri || '',
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </TouchableOpacity>
        <Text numberOfLines={1} style={styles.topTitle}>
          {shop.name}
        </Text>
        <TouchableOpacity onPress={() => toggleFavoriteShop(shop.id)} style={{ padding: 4 }}>
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={21}
            color={isFav ? Palette.red : Palette.text}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => shareShopLocation(shop.name, shop.address, shop.lat, shop.lng)}
          style={{ padding: 4 }}>
          <Ionicons name="share-social-outline" size={21} color={Palette.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, cartCount > 0 && { paddingBottom: 92 }]}
        showsVerticalScrollIndicator={false}>
        {/* Store Summary Header */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.shopTitle}>{shop.name}</Text>
              <Text style={styles.shopSub}>
                {shop.subType} • {formatDistance(shop.distanceKm)} away
              </Text>
              <Text style={styles.shopAddr}>
                {shop.address} ({shop.landmark})
              </Text>
            </View>
            <View style={styles.ratingBox}>
              <Text style={styles.ratingText}>{shop.rating.toFixed(1)} ★</Text>
            </View>
          </View>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: shop.isOpen ? Palette.greenSoft : Palette.redSoft },
              ]}>
              <Text style={[styles.badgeText, { color: shop.isOpen ? Palette.green : Palette.red }]}>
                {shop.isOpen ? 'Open Now' : 'Closed'}
              </Text>
            </View>

            <View
              style={[
                styles.badge,
                { backgroundColor: shop.isRegistered ? Palette.orangeSoft : Palette.amberBg },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  { color: shop.isRegistered ? Palette.orange : Palette.amberText },
                ]}>
                {shop.isRegistered
                  ? shop.isService
                    ? `Service Visit • ~${shop.etaMins} mins`
                    : `Delivers in ${shop.etaMins} mins • Fee ₹${shop.deliveryFee}`
                  : 'Walk-in Only • Directions Only'}
              </Text>
            </View>
          </View>

          <View style={styles.quickActionRow}>
            <TouchableOpacity
              onPress={() => openGoogleMapsDirections(shop.lat, shop.lng, shop.name)}
              style={styles.dirBtn}>
              <Ionicons name="navigate" size={16} color="#FFFFFF" />
              <Text style={styles.dirBtnText}>Get Directions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => callPhoneNumber(shop.phone)}
              style={styles.callBtn}>
              <Ionicons name="call-outline" size={16} color={Palette.navy} />
              <Text style={styles.callBtnText}>Call</Text>
            </TouchableOpacity>
          </View>
        </View>

        {!shop.isRegistered ? (
          <View style={styles.unregCard}>
            <Ionicons name="map-outline" size={32} color={Palette.navy} />
            <Text style={styles.unregTitle}>Not Registered for In-App Delivery</Text>
            <Text style={styles.unregSub}>
              This shop is listed so you can find it within 5 km. Tap "Get Directions" above to visit and buy in person.
            </Text>

            <TouchableOpacity
              disabled={alreadyInvited}
              onPress={() => {
                inviteShop(shop.id);
                Alert.alert('Request Noted', `We noted your request to invite ${shop.name} onto the app!`);
              }}
              style={[
                styles.inviteBtn,
                alreadyInvited && { backgroundColor: Palette.greenSoft, borderColor: Palette.green },
              ]}>
              <Text style={[styles.inviteBtnText, alreadyInvited && { color: Palette.green }]}>
                {alreadyInvited ? 'Invited to Join ✓' : 'Invite This Shop to Join App'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {shop.category === 'medical' && (
              <View style={styles.disclaimer}>
                <Ionicons name="information-circle-outline" size={16} color="#991B1B" />
                <Text style={styles.disclaimerText}>
                  Pharmacy notice: Valid prescription may be verified by the pharmacist at delivery.
                </Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>
              {shop.isService ? 'Available Services' : 'Items Available'}
            </Text>

            {shop.isService && (
              <View style={styles.slotBox}>
                <Text style={styles.slotLabel}>Choose Visit Time Slot</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {VISIT_SLOTS.map((slot) => (
                    <TouchableOpacity
                      key={slot}
                      onPress={() => setSelectedSlot(slot)}
                      style={[styles.slotChip, selectedSlot === slot && styles.slotChipActive]}>
                      <Text
                        style={[
                          styles.slotChipText,
                          selectedSlot === slot && { color: '#FFFFFF' },
                        ]}>
                        {slot}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {shop.items.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.shopSub}>
                  No catalog items added yet. Use the Quick Shopping List below to order!
                </Text>
              </View>
            ) : (
              shop.items.map((item) => {
                const qty = getQtyInCart(item.id);
                return (
                  <View key={item.id} style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        {item.tag ? (
                          <View style={styles.tagPill}>
                            <Text style={styles.tagText}>{item.tag}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.itemUnit}>{item.unit}</Text>
                      <Text style={styles.itemPrice}>₹{item.price}</Text>
                    </View>

                    {!item.inStock ? (
                      <View style={styles.oosBadge}>
                        <Text style={styles.oosText}>Out of Stock</Text>
                      </View>
                    ) : qty === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          addToCart(shop, item);
                          if (shop.isService) {
                            router.push({
                              pathname: '/cart',
                              params: { note: `Preferred Visit Slot: ${selectedSlot}` },
                            });
                          }
                        }}
                        style={styles.addBtn}>
                        <Text style={styles.addBtnText}>
                          {shop.isService ? 'BOOK' : 'ADD +'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          onPress={() => updateCartQty(item.id, -1)}
                          style={styles.stepBtn}>
                          <Text style={styles.stepSign}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepQty}>{qty}</Text>
                        <TouchableOpacity
                          onPress={() => updateCartQty(item.id, 1)}
                          style={styles.stepBtn}>
                          <Text style={styles.stepSign}>+</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}

            {(shop.supportsQuickList || shop.items.length === 0) && (
              <View style={styles.quickCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="sparkles" size={16} color={Palette.orange} />
                  <Text style={styles.quickTitle}>Smart Quick List / Prescription</Text>
                </View>
                <Text style={styles.quickSub}>
                  Type items (e.g. "2 milk, 1 sugar") or attach a handwritten list photo.
                </Text>
                <TextInput
                  value={quickListText}
                  onChangeText={setQuickListText}
                  multiline
                  placeholder="e.g. 1 kg sugar, 2 milk, 1 paracetamol strip..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.quickInput}
                />

                {photoUri && (
                  <View style={styles.photoPreviewRow}>
                    <Image source={{ uri: photoUri }} style={styles.photoThumb} />
                    <Text style={styles.photoAttachedText}>List photo attached</Text>
                    <TouchableOpacity onPress={() => setPhotoUri(null)}>
                      <Ionicons name="close-circle" size={20} color={Palette.red} />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.quickActionButtons}>
                  {shop.items.length > 0 && (
                    <TouchableOpacity onPress={handleAutoMatchList} style={styles.matchBtn}>
                      <Ionicons name="flash-outline" size={14} color={Palette.green} />
                      <Text style={styles.matchBtnText}>Auto-Add</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={handlePickPhoto} style={styles.photoBtn}>
                    <Ionicons name="camera-outline" size={14} color={Palette.navy} />
                    <Text style={styles.photoBtnText}>Attach Photo</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={handleCheckoutWithList} style={styles.quickBtn}>
                  <Text style={styles.quickBtnText}>Proceed to Checkout with List</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <FloatingCartBar bottomOffset={12} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 18, fontWeight: '800', color: Palette.text, marginBottom: 12 },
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
  topTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: Palette.text },
  container: { padding: 16 },
  heroCard: {
    backgroundColor: Palette.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 14,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  shopTitle: { fontSize: 19, fontWeight: '800', color: Palette.text },
  shopSub: { fontSize: 13, fontWeight: '600', color: Palette.subtext, marginTop: 3 },
  shopAddr: { fontSize: 12, color: Palette.subtext, marginTop: 4 },
  ratingBox: {
    backgroundColor: Palette.green,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  quickActionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.navy,
    paddingVertical: 11,
    borderRadius: 11,
  },
  dirBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Palette.navy,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
  },
  callBtnText: { color: Palette.navy, fontSize: 13, fontWeight: '800' },
  unregCard: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  unregTitle: { fontSize: 16, fontWeight: '800', color: Palette.text, marginTop: 10 },
  unregSub: { fontSize: 13, color: Palette.subtext, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  inviteBtn: {
    marginTop: 16,
    borderWidth: 1.5,
    borderColor: Palette.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  inviteBtnText: { color: Palette.orange, fontSize: 13, fontWeight: '800' },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.redSoft,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  disclaimerText: { flex: 1, fontSize: 11, fontWeight: '600', color: '#991B1B' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Palette.text, marginBottom: 10 },
  slotBox: {
    backgroundColor: Palette.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 12,
  },
  slotLabel: { fontSize: 12, fontWeight: '800', color: Palette.text, marginBottom: 8 },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  slotChipActive: { backgroundColor: Palette.green },
  slotChipText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 10,
  },
  itemName: { fontSize: 14, fontWeight: '800', color: Palette.text },
  tagPill: { backgroundColor: Palette.orangeSoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  tagText: { fontSize: 10, fontWeight: '800', color: Palette.orange },
  itemUnit: { fontSize: 12, color: Palette.subtext, marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '800', color: Palette.text, marginTop: 4 },
  addBtn: {
    borderWidth: 1.5,
    borderColor: Palette.green,
    backgroundColor: Palette.greenSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9,
  },
  addBtnText: { color: Palette.green, fontSize: 12, fontWeight: '800' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.green,
    borderRadius: 9,
    overflow: 'hidden',
  },
  stepBtn: { paddingHorizontal: 11, paddingVertical: 7 },
  stepSign: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  stepQty: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  oosBadge: { backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  oosText: { fontSize: 11, fontWeight: '700', color: Palette.subtext },
  quickCard: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    marginTop: 8,
  },
  quickTitle: { fontSize: 14, fontWeight: '800', color: Palette.text },
  quickSub: { fontSize: 12, color: Palette.subtext, marginTop: 3, marginBottom: 10 },
  quickInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    padding: 10,
    minHeight: 68,
    fontSize: 13,
    color: Palette.text,
    textAlignVertical: 'top',
  },
  photoPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 10,
  },
  photoThumb: { width: 42, height: 42, borderRadius: 8 },
  photoAttachedText: { flex: 1, fontSize: 12, fontWeight: '700', color: Palette.text },
  quickActionButtons: { flexDirection: 'row', gap: 8, marginTop: 10 },
  matchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Palette.greenSoft,
    borderWidth: 1,
    borderColor: Palette.green,
    paddingVertical: 9,
    borderRadius: 10,
  },
  matchBtnText: { fontSize: 12, fontWeight: '800', color: Palette.green },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 9,
    borderRadius: 10,
  },
  photoBtnText: { fontSize: 12, fontWeight: '800', color: Palette.navy },
  quickBtn: {
    marginTop: 10,
    backgroundColor: Palette.navy,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  quickBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  primaryBtn: { backgroundColor: Palette.orange, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
