import { Tabs } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/constants/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 6);

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: C.white,
        borderTopColor: C.divider,
        borderTopWidth: 1,
        height: 62 + bottomPad,
        paddingBottom: bottomPad,
        paddingTop: 8,
        paddingHorizontal: 12,
      },
      tabBarActiveTintColor: C.primary,
      tabBarInactiveTintColor: C.textHint,
      tabBarLabelStyle: { ...F.xs, fontWeight: '700' },
      tabBarItemStyle: {
        borderRadius: 8,
        marginHorizontal: 3,
      },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Tổng quan',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>▦</Text>,
      }} />
      <Tabs.Screen name="history" options={{
        title: 'Phiên',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>↺</Text>,
      }} />
      <Tabs.Screen name="settings" options={{
        title: 'Cài đặt',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>⚙</Text>,
      }} />
    </Tabs>
  );
}
