import * as SecureStore from 'expo-secure-store';
import { Alert, Linking, Platform, Share } from 'react-native';

const MEMORY_FALLBACK = new Map<string, string>();

/**
 * Stores sensitive session payloads in Android Keystore / iOS Keychain via SecureStore.
 * Falls back safely on web preview environments where SecureStore native module is absent.
 */
export async function saveSecureValue(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      MEMORY_FALLBACK.set(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function getSecureValue(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return MEMORY_FALLBACK.get(key) ?? null;
    }
  }
  return SecureStore.getItemAsync(key);
}

export async function deleteSecureValue(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.removeItem(key);
    } catch {
      MEMORY_FALLBACK.delete(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export function sanitizeText(value: string, maxLength = 120): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function normalizePhone(value: string): string {
  return value.replace(/[^\d+]/g, '').slice(0, 14);
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export async function shareShopLocation(
  shopName: string,
  address: string,
  lat: number,
  lng: number
): Promise<void> {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  try {
    await Share.share({
      message: `${shopName}\n${address}\nDirections: ${mapsUrl}`,
    });
  } catch {
    Alert.alert('Share Unavailable', 'Could not open share dialog.');
  }
}

export async function openGoogleMapsDirections(lat: number, lng: number, label: string): Promise<void> {
  const encodedLabel = encodeURIComponent(label);
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${lat},${lng}&q=${encodedLabel}`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&query=${encodedLabel}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
      return;
    }
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  } catch {
    Alert.alert('Directions Unavailable', 'Could not open Maps on this device.');
  }
}

export async function callPhoneNumber(phone?: string): Promise<void> {
  if (!phone) {
    Alert.alert('No Phone Listed', 'This shop has not added a phone number yet.');
    return;
  }
  const telUrl = `tel:${normalizePhone(phone)}`;
  try {
    await Linking.openURL(telUrl);
  } catch {
    Alert.alert('Call Unavailable', `Please dial ${phone} directly.`);
  }
}
