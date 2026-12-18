import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';

import { Palette } from '@/constants/palette';
import { useApp } from '@/context/AppContext';

export default function TabsLayout() {
  const { orders, strings } = useApp();
  const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Palette.orange,
        tabBarInactiveTintColor: Palette.subtext,
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: '#FFFFFF',
          borderTopColor: Palette.border,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: strings.homeTab,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="home" size={size} color={focused ? Palette.orange : Palette.subtext} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: strings.mapTab,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="map-outline"
              size={size}
              color={focused ? Palette.orange : Palette.subtext}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: strings.ordersTab,
          tabBarBadge: activeOrders > 0 ? activeOrders : undefined,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="receipt-outline"
              size={size}
              color={focused ? Palette.orange : Palette.subtext}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="shop-mode"
        options={{
          title: strings.shopModeTab,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="storefront-outline"
              size={size}
              color={focused ? Palette.orange : Palette.subtext}
            />
          ),
        }}
      />
    </Tabs>
  );
}
