import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import { CATEGORIES, NEIGHBORHOODS } from '@/data/mockData';
import { CategoryId, UserRole } from '@/types/app';
import { isValidPhone, sanitizeText } from '@/utils/secureStorage';

export default function LoginScreen() {
  const { loginUser, registerOwnerShop, selectedArea, setSelectedAreaId } = useApp();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [role, setRole] = useState<UserRole>('customer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [address, setAddress] = useState('Flat 3B, Shanthi Colony, Anna Nagar');

  // Shop Owner signup fields
  const [shopName, setShopName] = useState('');
  const [shopCategory, setShopCategory] = useState<CategoryId>('groceries');
  const [shopSubType, setShopSubType] = useState('Petty Shop');
  const [shopAddress, setShopAddress] = useState('');
  const [deliversInApp, setDeliversInApp] = useState(true);
  const [firstItemName, setFirstItemName] = useState('');
  const [firstItemPrice, setFirstItemPrice] = useState('');

  const [isBusy, setIsBusy] = useState(false);

  const handleRequestOtp = () => {
    if (!isValidPhone(phone)) {
      Alert.alert('Invalid Phone', 'Enter a valid 10-digit mobile number.');
      return;
    }
    setOtpSent(true);
    setOtp('1234');
    Alert.alert('Demo OTP Sent', 'Use OTP 1234 to sign in (client-side demo).');
  };

  const handleSubmit = async () => {
    if (isBusy) return;
    if (!isValidPhone(phone)) {
      Alert.alert('Invalid Phone', 'Enter a valid 10-digit mobile number.');
      return;
    }
    if (!otpSent) {
      handleRequestOtp();
      return;
    }
    if (otp.trim().length < 4) {
      Alert.alert('Invalid OTP', 'Enter the 4-digit OTP (demo: 1234).');
      return;
    }
    if (mode === 'signup' && sanitizeText(name).length < 2) {
      Alert.alert('Name Required', 'Please enter your name.');
      return;
    }

    setIsBusy(true);
    try {
      const displayName =
        sanitizeText(name) || (role === 'owner' ? 'Shop Partner' : 'Vijay Kumar');

      if (mode === 'signup' && role === 'owner') {
        if (sanitizeText(shopName).length < 2 || sanitizeText(shopAddress).length < 3) {
          Alert.alert('Shop Details Needed', 'Enter your shop name and shop location.');
          setIsBusy(false);
          return;
        }
        const selectedCatMeta = CATEGORIES.find((c) => c.id === shopCategory);
        await loginUser({
          name: displayName,
          phone,
          role: 'owner',
          areaName: selectedArea.name,
          address: shopAddress,
        });
        await registerOwnerShop({
          name: shopName,
          category: shopCategory,
          subType: shopSubType || selectedCatMeta?.title || 'Local Shop',
          address: shopAddress,
          landmark: selectedArea.name,
          phone,
          isRegistered: deliversInApp,
          isService: Boolean(selectedCatMeta?.isService),
          deliveryFee: deliversInApp ? 15 : 0,
          supportsQuickList: true,
          initialItemName: firstItemName || undefined,
          initialItemPrice: Number(firstItemPrice) || undefined,
          initialItemUnit: selectedCatMeta?.isService ? '1 visit' : '1 unit',
        });
        return;
      }

      await loginUser({
        name: displayName,
        phone,
        role,
        areaName: selectedArea.name,
        address,
        ownedShopId: role === 'owner' ? 'shop-1' : undefined,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const quickDemoLogin = async (demoRole: UserRole) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await loginUser({
        name: demoRole === 'owner' ? 'Murugan (Shop Owner)' : 'Vijay Kumar',
        phone: demoRole === 'owner' ? '+91 98401 11223' : '+91 98765 43210',
        role: demoRole,
        areaName: selectedArea.name,
        address: 'Flat 3B, Shanthi Colony, Anna Nagar',
        ownedShopId: demoRole === 'owner' ? 'shop-1' : undefined,
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.brandRow}>
            <View style={styles.logoBox}>
              <Ionicons name="location" size={26} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brandTitle}>NearBuy 5km</Text>
              <Text style={styles.brandSub}>Shops, groceries, medical & services near you</Text>
            </View>
          </View>

          <View style={styles.securityBanner}>
            <Ionicons name="shield-checkmark" size={16} color={Palette.green} />
            <Text style={styles.securityText}>
              Encrypted local session • Only shares details with your chosen shop
            </Text>
          </View>

          {/* Login / Sign Up Switch */}
          <View style={styles.segmentWrap}>
            <TouchableOpacity
              onPress={() => setMode('login')}
              style={[styles.segmentBtn, mode === 'login' && styles.segmentBtnActive]}>
              <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                Login
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setMode('signup')}
              style={[styles.segmentBtn, mode === 'signup' && styles.segmentBtnActive]}>
              <Text style={[styles.segmentText, mode === 'signup' && styles.segmentTextActive]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {/* Role Selector */}
          <Text style={styles.sectionLabel}>I am signing in as:</Text>
          <View style={styles.roleRow}>
            <TouchableOpacity
              onPress={() => setRole('customer')}
              style={[styles.roleCard, role === 'customer' && styles.roleCardActive]}>
              <Ionicons
                name="person-outline"
                size={20}
                color={role === 'customer' ? Palette.orange : Palette.subtext}
              />
              <Text style={[styles.roleTitle, role === 'customer' && { color: Palette.orange }]}>
                Customer
              </Text>
              <Text style={styles.roleSub}>Order or get directions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setRole('owner')}
              style={[styles.roleCard, role === 'owner' && styles.roleCardActive]}>
              <Ionicons
                name="storefront-outline"
                size={20}
                color={role === 'owner' ? Palette.orange : Palette.subtext}
              />
              <Text style={[styles.roleTitle, role === 'owner' && { color: Palette.orange }]}>
                Shop Owner
              </Text>
              <Text style={styles.roleSub}>List items & location</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            {mode === 'signup' && (
              <>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />
              </>
            )}

            <Text style={styles.inputLabel}>Mobile Number</Text>
            <View style={styles.phoneRow}>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="e.g. 9876543210"
                placeholderTextColor="#9CA3AF"
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
              />
              <TouchableOpacity onPress={handleRequestOtp} style={styles.otpBtn}>
                <Text style={styles.otpBtnText}>{otpSent ? 'Resend' : 'Get OTP'}</Text>
              </TouchableOpacity>
            </View>

            {otpSent && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.inputLabel}>OTP (Demo: 1234)</Text>
                <TextInput
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="Enter 4-digit OTP"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />
              </View>
            )}

            <Text style={[styles.inputLabel, { marginTop: 12 }]}>Your Neighborhood (5 km center)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {NEIGHBORHOODS.map((area) => (
                <TouchableOpacity
                  key={area.id}
                  onPress={() => setSelectedAreaId(area.id)}
                  style={[
                    styles.areaChip,
                    selectedArea.id === area.id && styles.areaChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.areaChipText,
                      selectedArea.id === area.id && { color: '#FFFFFF' },
                    ]}>
                    {area.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {mode === 'signup' && role === 'customer' && (
              <>
                <Text style={styles.inputLabel}>Delivery Address</Text>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Door no, Street, Landmark"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />
              </>
            )}

            {mode === 'signup' && role === 'owner' && (
              <View style={styles.ownerFields}>
                <Text style={styles.ownerHeading}>Shop / Service Setup</Text>
                <Text style={styles.inputLabel}>Shop or Service Name</Text>
                <TextInput
                  value={shopName}
                  onChangeText={setShopName}
                  placeholder="e.g. Selvam Petty & Grocery Store"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />

                <Text style={styles.inputLabel}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => {
                        setShopCategory(cat.id);
                        setShopSubType(cat.id === 'groceries' ? 'Petty Shop' : cat.title);
                      }}
                      style={[
                        styles.areaChip,
                        shopCategory === cat.id && styles.areaChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.areaChipText,
                          shopCategory === cat.id && { color: '#FFFFFF' },
                        ]}>
                        {cat.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.inputLabel}>Shop Type (e.g. Superstore, Petty Shop, Clinic)</Text>
                <TextInput
                  value={shopSubType}
                  onChangeText={setShopSubType}
                  placeholder="Superstore / Petty Shop / Plumber"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />

                <Text style={styles.inputLabel}>Shop Location / Address</Text>
                <TextInput
                  value={shopAddress}
                  onChangeText={setShopAddress}
                  placeholder="Street, Main Road, Landmark"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={() => setDeliversInApp((v) => !v)}
                  style={styles.toggleRow}>
                  <Ionicons
                    name={deliversInApp ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={deliversInApp ? Palette.green : Palette.subtext}
                  />
                  <Text style={styles.toggleText}>
                    Register for In-App Orders & Delivery (uncheck for Directions Only)
                  </Text>
                </TouchableOpacity>

                <View style={styles.rowTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>First Item / Service</Text>
                    <TextInput
                      value={firstItemName}
                      onChangeText={setFirstItemName}
                      placeholder="e.g. Rice 1kg"
                      placeholderTextColor="#9CA3AF"
                      style={styles.input}
                    />
                  </View>
                  <View style={{ width: 96 }}>
                    <Text style={styles.inputLabel}>Price (₹)</Text>
                    <TextInput
                      value={firstItemPrice}
                      onChangeText={setFirstItemPrice}
                      keyboardType="numeric"
                      placeholder="60"
                      placeholderTextColor="#9CA3AF"
                      style={styles.input}
                    />
                  </View>
                </View>
              </View>
            )}

            <TouchableOpacity
              disabled={isBusy}
              onPress={handleSubmit}
              style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>
                {mode === 'login' ? 'Continue' : role === 'owner' ? 'Register Shop & Enter' : 'Create Account'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Instant 1-tap Demo Login for quick testing */}
          <Text style={styles.demoHeading}>Quick Instant Preview</Text>
          <View style={styles.demoRow}>
            <TouchableOpacity
              onPress={() => quickDemoLogin('customer')}
              style={[styles.demoBtn, { borderColor: Palette.orange }]}>
              <Text style={[styles.demoBtnText, { color: Palette.orange }]}>
                Demo Customer →
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => quickDemoLogin('owner')}
              style={[styles.demoBtn, { borderColor: Palette.green }]}>
              <Text style={[styles.demoBtnText, { color: Palette.green }]}>
                Demo Shop Owner →
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  container: { padding: 20, paddingBottom: 40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Palette.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 22, fontWeight: '800', color: Palette.text },
  brandSub: { fontSize: 12, color: Palette.subtext, marginTop: 2 },
  securityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.greenSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 16,
  },
  securityText: { flex: 1, fontSize: 11, fontWeight: '600', color: '#146C4C' },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#FFFFFF' },
  segmentText: { fontSize: 13, fontWeight: '700', color: Palette.subtext },
  segmentTextActive: { color: Palette.text },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: Palette.text, marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  roleCard: {
    flex: 1,
    backgroundColor: Palette.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Palette.border,
    gap: 4,
  },
  roleCardActive: { borderColor: Palette.orange, backgroundColor: Palette.orangeSoft },
  roleTitle: { fontSize: 14, fontWeight: '800', color: Palette.text },
  roleSub: { fontSize: 11, color: Palette.subtext },
  card: {
    backgroundColor: Palette.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  inputLabel: { fontSize: 12, fontWeight: '700', color: Palette.text, marginBottom: 6 },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Palette.text,
    marginBottom: 12,
  },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  otpBtn: {
    backgroundColor: Palette.navy,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
  },
  otpBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  areaChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  areaChipActive: { backgroundColor: Palette.orange },
  areaChipText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  ownerFields: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 14,
    marginTop: 4,
  },
  ownerHeading: { fontSize: 14, fontWeight: '800', color: Palette.orange, marginBottom: 10 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  toggleText: { flex: 1, fontSize: 12, fontWeight: '600', color: Palette.text },
  rowTwo: { flexDirection: 'row', gap: 10 },
  submitBtn: {
    backgroundColor: Palette.orange,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  demoHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.subtext,
    textAlign: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    borderWidth: 1.5,
    backgroundColor: Palette.card,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 13, fontWeight: '800' },
});
