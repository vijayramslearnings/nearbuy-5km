import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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

import { LANGUAGE_LABELS } from '@/constants/i18n';
import { Palette } from '@/constants/palette';
import { USER_AVATAR_IMAGE } from '@/constants/shopImages';
import { useApp } from '@/context/AppContext';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    session,
    language,
    setLanguage,
    savedAddresses,
    addSavedAddress,
    selectActiveAddress,
    favoriteShopIds,
    shops,
    switchRole,
    logoutUser,
  } = useApp();

  const [newLabel, setNewLabel] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [showAddrForm, setShowAddrForm] = useState(false);

  const favoriteShops = shops.filter((s) => favoriteShopIds.includes(s.id));

  const handleSaveAddress = () => {
    if (newAddr.trim().length < 5) {
      Alert.alert('Address Too Short', 'Enter a valid street address or landmark.');
      return;
    }
    addSavedAddress(newLabel || 'Other', newAddr);
    selectActiveAddress(newAddr).catch(() => {});
    setNewLabel('');
    setNewAddr('');
    setShowAddrForm(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Profile & Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* User Summary */}
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <Image source={USER_AVATAR_IMAGE} style={styles.avatarImg} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{session?.name || 'Guest'}</Text>
              <Text style={styles.sub}>{session?.phone || ''}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>
                  {session?.role === 'owner' ? 'Shop Owner Mode' : 'Customer Mode'}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={async () => {
              const next = session?.role === 'owner' ? 'customer' : 'owner';
              await switchRole(next);
              router.replace(next === 'owner' ? '/(tabs)/shop-mode' : '/(tabs)');
            }}
            style={styles.switchBtn}>
            <Ionicons name="swap-horizontal" size={16} color={Palette.orange} />
            <Text style={styles.switchBtnText}>
              Switch to {session?.role === 'owner' ? 'Customer Mode' : 'Shop Owner Mode'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Language Switcher (Client-side i18n) */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>App Language (Instant Client Switch)</Text>
          <View style={styles.langRow}>
            {LANGUAGE_LABELS.map((item) => {
              const active = language === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  onPress={() => setLanguage(item.code)}
                  style={[styles.langChip, active && styles.langChipActive]}>
                  <Text style={[styles.langText, active && { color: '#FFFFFF' }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Saved Addresses */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Saved Delivery Addresses</Text>
            <TouchableOpacity onPress={() => setShowAddrForm((v) => !v)}>
              <Text style={styles.linkText}>{showAddrForm ? 'Cancel' : '+ Add New'}</Text>
            </TouchableOpacity>
          </View>

          {showAddrForm && (
            <View style={styles.addrForm}>
              <TextInput
                value={newLabel}
                onChangeText={setNewLabel}
                placeholder="Label (e.g. Parents, Home)"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
              />
              <TextInput
                value={newAddr}
                onChangeText={setNewAddr}
                placeholder="Door no, Street, Landmark"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
              />
              <TouchableOpacity onPress={handleSaveAddress} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Save Address</Text>
              </TouchableOpacity>
            </View>
          )}

          {savedAddresses.map((item) => {
            const isSelected = session?.address === item.address;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => selectActiveAddress(item.address)}
                style={[styles.addrRow, isSelected && styles.addrRowActive]}>
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isSelected ? Palette.orange : Palette.subtext}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrLabel}>{item.label}</Text>
                  <Text style={styles.addrText}>{item.address}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Favorite Shops */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Favorite Shops ({favoriteShops.length})</Text>
          {favoriteShops.length === 0 ? (
            <Text style={styles.sub}>Tap the heart icon on any shop to save it here.</Text>
          ) : (
            favoriteShops.map((shop) => (
              <TouchableOpacity
                key={shop.id}
                onPress={() => router.push(`/shop/${shop.id}`)}
                style={styles.favRow}>
                <Ionicons name="heart" size={16} color={Palette.red} />
                <Text numberOfLines={1} style={styles.favName}>
                  {shop.name}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Palette.subtext} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Privacy & Security Summary */}
        <View style={styles.card}>
          <View style={styles.secHeader}>
            <Ionicons name="shield-checkmark" size={18} color={Palette.green} />
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
              Client Security & Data Protection
            </Text>
          </View>
          <Text style={styles.secBullet}>• Hardware-encrypted local storage (`SecureStore`)</Text>
          <Text style={styles.secBullet}>• Foreground-only GPS (no background tracking)</Text>
          <Text style={styles.secBullet}>• Zero UPI PIN or card data stored in app</Text>
          <Text style={styles.secBullet}>• Android backup disabled (`allowBackup: false`)</Text>
        </View>

        <TouchableOpacity
          onPress={() =>
            Alert.alert('Logout', 'Clear local session and return to login?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Logout', style: 'destructive', onPress: () => logoutUser() },
            ])
          }
          style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={Palette.red} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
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
  container: { padding: 16, paddingBottom: 36 },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  name: { fontSize: 17, fontWeight: '800', color: Palette.text },
  sub: { fontSize: 12, color: Palette.subtext, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Palette.greenSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 5,
  },
  roleText: { fontSize: 11, fontWeight: '800', color: Palette.green },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.orangeSoft,
    paddingVertical: 10,
    borderRadius: 10,
  },
  switchBtnText: { fontSize: 13, fontWeight: '800', color: Palette.orange },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Palette.text, marginBottom: 10 },
  langRow: { flexDirection: 'row', gap: 8 },
  langChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  langChipActive: { backgroundColor: Palette.orange },
  langText: { fontSize: 13, fontWeight: '800', color: Palette.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { fontSize: 12, fontWeight: '800', color: Palette.orange, marginBottom: 10 },
  addrForm: { marginBottom: 10 },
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
  saveBtn: {
    backgroundColor: Palette.green,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    marginBottom: 4,
  },
  addrRowActive: { backgroundColor: Palette.orangeSoft },
  addrLabel: { fontSize: 13, fontWeight: '800', color: Palette.text },
  addrText: { fontSize: 12, color: Palette.subtext },
  favRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  favName: { flex: 1, fontSize: 13, fontWeight: '700', color: Palette.text },
  secHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  secBullet: { fontSize: 12, color: Palette.subtext, marginBottom: 4 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.redSoft,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  logoutText: { fontSize: 14, fontWeight: '800', color: Palette.red },
});
