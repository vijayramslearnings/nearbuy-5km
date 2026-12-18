import { DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Palette } from '@/constants/palette';
import { AppProvider, useApp } from '@/context/AppContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { session, isAuthReady } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isAuthReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isAuthReady]);

  useEffect(() => {
    if (!isAuthReady) return;
    const onLoginRoute = segments[0] === 'login';
    if (!session && !onLoginRoute) {
      router.replace('/login');
    } else if (session && onLoginRoute) {
      router.replace(session.role === 'owner' ? '/(tabs)/shop-mode' : '/(tabs)');
    }
  }, [isAuthReady, router, segments, session]);

  if (!isAuthReady) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.bg },
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="category/[id]" />
      <Stack.Screen name="shop/[id]" />
      <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const { width } = useWindowDimensions();

  const content = (
    <SafeAreaProvider>
      <AppProvider>
        <ThemeProvider value={DefaultTheme}>
          <RootNavigator />
        </ThemeProvider>
      </AppProvider>
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web' && width > 520) {
    return (
      <View style={webStyles.outer}>
        <View style={webStyles.phoneFrame}>{content}</View>
      </View>
    );
  }

  return content;
}

const webStyles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    maxHeight: 880,
    backgroundColor: Palette.bg,
    overflow: 'hidden',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
  },
});
