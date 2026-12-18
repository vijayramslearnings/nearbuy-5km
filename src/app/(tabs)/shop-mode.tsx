import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';
import { CATEGORIES } from '@/data/mockData';
import { CategoryId, OrderStatus } from '@/types/app';
import { sanitizeText } from '@/utils/secureStorage';

export default function ShopModeScreen() {
  const {
    session,
    shops,
    orders,
    switchRole,
    registerOwnerShop,
    toggleShopOpen,
    toggleShopDeliveryMode,
    addShopItem,
    toggleShopItemStock,
    advanceOrderStatus,
  } = useApp();

  // Registration form for new shop owners
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryId>('groceries');
  const [newSubType, setNewSubType] = useState('Petty Shop');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState(session?.phone || '');
  const [newDelivers, setNewDelivers] = useState(true);

  // Add item form
  const [itemName, setItemName] = useState('');
  const [itemUnit, setItemUnit] = useState('');
  const [itemPrice, setItemPrice] = useState('');

  const ownedShop =
    shops.find((s) => s.id === session?.ownedShopId) ||
    shops.find((s) => s.ownerId === session?.id) ||
    null;

  const incomingOrders = ownedShop
    ? orders.filter((o) => o.shopId === ownedShop.id)
    : [];

  const handleRegisterNewShop = async () => {
    if (sanitizeText(newName).length < 2 || sanitizeText(newAddress).length < 3) {
      Alert.alert('Missing Info', 'Please enter your shop name and address.');
      return;
    }
    const catMeta = CATEGORIES.find((c) => c.id === newCategory);
    await registerOwnerShop({
      name: newName,
      category: newCategory,
      subType: newSubType || catMeta?.title || 'Local Shop',
      address: newAddress,
      landmark: 'Within 5 km',
      phone: newPhone || '+91 98400 00000',
      isRegistered: newDelivers,
      isService: Boolean(catMeta?.isService),
      deliveryFee: newDelivers ? 15 : 0,
      supportsQuickList: true,
    });
    setNewName('');
    setNewAddress('');
    setShowRegisterForm(false);
    Alert.alert('Shop Live!', 'Your shop is now visible to customers within 5 km.');
  };

  const handleAddItem = () => {
    if (!ownedShop) return;
    if (sanitizeText(itemName).length < 2) {
      Alert.alert('Item Name Needed', 'Enter an item or service name.');
      return;
    }
    const parsedPrice = Number(itemPrice);
    if (!parsedPrice || parsedPrice <= 0) {
      Alert.alert('Valid Price Needed', 'Enter a price greater than ₹0.');
      return;
    }
    addShopItem(ownedShop.id, {
      name: itemName,
      unit: itemUnit || (ownedShop.isService ? '1 visit' : '1 unit'),
      price: parsedPrice,
      inStock: true,
    });
    setItemName('');
    setItemUnit('');
    setItemPrice('');
  };

  const nextActionForStatus = (status: OrderStatus): { label: string; next: OrderStatus } | null => {
    switch (status) {
      case 'placed':
        return { label: 'Accept Order', next: 'accepted' };
      case 'accepted':
        return { label: 'Start Packing', next: 'packing' };
      case 'packing':
        return { label: 'Out for Delivery', next: 'out_for_delivery' };
      case 'out_for_delivery':
        return { label: 'Mark Delivered', next: 'delivered' };
      default:
        return null;
    }
  };

  if (session?.role !== 'owner' || showRegisterForm || !ownedShop) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Shop Owner Portal</Text>
          <Text style={styles.sub}>
            Register your grocery, petty shop, medical, hotel, plumber or hardware store for nearby 5 km customers.
          </Text>

          {session?.role !== 'owner' && (
            <TouchableOpacity
              onPress={() => switchRole('owner')}
              style={styles.switchBanner}>
              <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
              <Text style={styles.switchBannerText}>
                Switch to Demo Shop Owner (Sri Murugan Superstore)
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Register Your Shop / Service</Text>

            <Text style={styles.label}>Shop / Service Name</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Raja Petty Shop & Groceries"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => {
                    setNewCategory(cat.id);
                    setNewSubType(cat.id === 'groceries' ? 'Petty Shop' : cat.title);
                  }}
                  style={[
                    styles.catPill,
                    newCategory === cat.id && { backgroundColor: Palette.orange },
                  ]}>
                  <Text
                    style={[
                      styles.catPillText,
                      newCategory === cat.id && { color: '#FFFFFF' },
                    ]}>
                    {cat.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Shop Type (e.g. Superstore, Petty Shop, Plumber)</Text>
            <TextInput
              value={newSubType}
              onChangeText={setNewSubType}
              placeholder="Petty Shop / Superstore / Medical"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Shop Location / Street Address</Text>
            <TextInput
              value={newAddress}
              onChangeText={setNewAddress}
              placeholder="Door No, Street, Landmark"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Contact Phone</Text>
            <TextInput
              value={newPhone}
              onChangeText={setNewPhone}
              keyboardType="phone-pad"
              placeholder="+91 98400 00000"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Accept In-App Delivery / Booking</Text>
              <Switch
                value={newDelivers}
                onValueChange={setNewDelivers}
                trackColor={{ true: Palette.green }}
              />
            </View>

            <TouchableOpacity onPress={handleRegisterNewShop} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Publish Shop Within 5 km</Text>
            </TouchableOpacity>

            {showRegisterForm && ownedShop && (
              <TouchableOpacity
                onPress={() => setShowRegisterForm(false)}
                style={styles.cancelLink}>
                <Text style={styles.cancelLinkText}>Back to my shop dashboard</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.ownerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{ownedShop.name}</Text>
            <Text style={styles.sub}>
              {ownedShop.subType} • {ownedShop.address}
            </Text>
          </View>
          <TouchableOpacity onPress={() => switchRole('customer')} style={styles.custSwitchBtn}>
            <Text style={styles.custSwitchText}>Customer View</Text>
          </TouchableOpacity>
        </View>

        {/* Shop Status Controls */}
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>Shop Status ({ownedShop.isOpen ? 'Open' : 'Closed'})</Text>
              <Text style={styles.smallSub}>Visible to customers within 5 km</Text>
            </View>
            <Switch
              value={ownedShop.isOpen}
              onValueChange={() => toggleShopOpen(ownedShop.id)}
              trackColor={{ true: Palette.green }}
            />
          </View>

          <View style={[styles.switchRow, { marginBottom: 0, paddingTop: 10, borderTopWidth: 1, borderTopColor: Palette.border }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.switchLabel}>
                {ownedShop.isRegistered ? 'In-App Ordering Active' : 'Directions Only Mode'}
              </Text>
              <Text style={styles.smallSub}>
                Turn off if you only want walk-in customers via Google Maps
              </Text>
            </View>
            <Switch
              value={ownedShop.isRegistered}
              onValueChange={() => toggleShopDeliveryMode(ownedShop.id)}
              trackColor={{ true: Palette.orange }}
            />
          </View>
        </View>

        {/* Incoming Orders Queue */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Incoming Orders ({incomingOrders.length})</Text>
          <TouchableOpacity onPress={() => setShowRegisterForm(true)}>
            <Text style={styles.linkText}>+ Add Another Shop</Text>
          </TouchableOpacity>
        </View>

        {incomingOrders.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.smallSub}>No incoming orders for this shop yet.</Text>
          </View>
        ) : (
          incomingOrders.map((ord) => {
            const action = nextActionForStatus(ord.status);
            return (
              <View key={ord.id} style={styles.card}>
                <View style={styles.ownerTop}>
                  <Text style={styles.orderId}>
                    {ord.id} • {ord.customerName}
                  </Text>
                  <Text style={styles.orderAmt}>₹{ord.total}</Text>
                </View>
                <Text style={styles.smallSub}>
                  {ord.deliveryAddress} • {ord.paymentMethod}
                </Text>
                {ord.items.map((l) => (
                  <Text key={l.itemId} style={styles.itemSummary}>
                    • {l.quantity} × {l.name}
                  </Text>
                ))}
                {ord.quickListNote ? (
                  <Text style={styles.noteLine}>Note: {ord.quickListNote}</Text>
                ) : null}

                <View style={styles.orderActions}>
                  <View style={styles.statusChip}>
                    <Text style={styles.statusChipText}>{ord.status.replace(/_/g, ' ').toUpperCase()}</Text>
                  </View>
                  {action && (
                    <TouchableOpacity
                      onPress={() => advanceOrderStatus(ord.id, action.next)}
                      style={styles.acceptBtn}>
                      <Text style={styles.acceptBtnText}>{action.label}</Text>
                    </TouchableOpacity>
                  )}
                  {ord.status === 'placed' && (
                    <TouchableOpacity
                      onPress={() => advanceOrderStatus(ord.id, 'cancelled')}
                      style={styles.rejectBtn}>
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}

        {/* Inventory / Item Manager */}
        <Text style={[styles.sectionTitle, { marginTop: 6, marginBottom: 8 }]}>
          Add Item / Service
        </Text>
        <View style={styles.card}>
          <TextInput
            value={itemName}
            onChangeText={setItemName}
            placeholder="Item or service name (e.g. Basmati Rice)"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              value={itemUnit}
              onChangeText={setItemUnit}
              placeholder="Unit (e.g. 1 kg)"
              placeholderTextColor="#9CA3AF"
              style={[styles.input, { flex: 1 }]}
            />
            <TextInput
              value={itemPrice}
              onChangeText={setItemPrice}
              keyboardType="numeric"
              placeholder="Price ₹"
              placeholderTextColor="#9CA3AF"
              style={[styles.input, { width: 105 }]}
            />
          </View>
          <TouchableOpacity onPress={handleAddItem} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>+ Add to Shop Catalog</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>
          Catalog Stock ({ownedShop.items.length})
        </Text>
        {ownedShop.items.map((item) => (
          <View key={item.id} style={styles.stockRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.stockName}>{item.name}</Text>
              <Text style={styles.smallSub}>
                {item.unit} • ₹{item.price}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => toggleShopItemStock(ownedShop.id, item.id)}
              style={[
                styles.stockToggle,
                { backgroundColor: item.inStock ? Palette.greenSoft : Palette.redSoft },
              ]}>
              <Text
                style={[
                  styles.stockToggleText,
                  { color: item.inStock ? Palette.green : Palette.red },
                ]}>
                {item.inStock ? 'In Stock' : 'Out of Stock'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  container: { padding: 16, paddingBottom: 36 },
  ownerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 19, fontWeight: '800', color: Palette.text },
  sub: { fontSize: 12, color: Palette.subtext, marginTop: 2, marginBottom: 10 },
  custSwitchBtn: {
    backgroundColor: Palette.orangeSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  custSwitchText: { fontSize: 11, fontWeight: '800', color: Palette.orange },
  switchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.green,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 14,
  },
  switchBannerText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: Palette.text, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', color: Palette.text, marginBottom: 5 },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Palette.text,
    marginBottom: 10,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  catPillText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  switchLabel: { fontSize: 13, fontWeight: '800', color: Palette.text },
  smallSub: { fontSize: 11, color: Palette.subtext, marginTop: 2 },
  primaryBtn: {
    backgroundColor: Palette.orange,
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  cancelLink: { alignItems: 'center', marginTop: 12 },
  cancelLinkText: { fontSize: 12, fontWeight: '700', color: Palette.subtext },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Palette.text },
  linkText: { fontSize: 12, fontWeight: '800', color: Palette.orange },
  orderId: { fontSize: 14, fontWeight: '800', color: Palette.text },
  orderAmt: { fontSize: 15, fontWeight: '800', color: Palette.green },
  itemSummary: { fontSize: 12, color: Palette.text, marginTop: 4 },
  noteLine: { fontSize: 12, color: Palette.amberText, marginTop: 4, fontWeight: '600' },
  orderActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  statusChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  statusChipText: { fontSize: 10, fontWeight: '800', color: Palette.text },
  acceptBtn: {
    backgroundColor: Palette.green,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  acceptBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  rejectBtn: {
    backgroundColor: Palette.redSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  rejectBtnText: { color: Palette.red, fontSize: 11, fontWeight: '800' },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.card,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 8,
  },
  stockName: { fontSize: 14, fontWeight: '700', color: Palette.text },
  stockToggle: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  stockToggleText: { fontSize: 11, fontWeight: '800' },
});
