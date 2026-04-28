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
        borderTopColor: C.border,
        borderTopWidth: 1,
        height: 54 + bottomPad,
        paddingBottom: bottomPad,
        paddingTop: 6,
      },
      tabBarActiveTintColor: C.primary,
      tabBarInactiveTintColor: C.textHint,
      tabBarLabelStyle: { ...F.xs, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Phòng',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>🏠</Text>,
      }} />
      <Tabs.Screen name="history" options={{
        title: 'Lịch sử',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>📋</Text>,
      }} />
      <Tabs.Screen name="settings" options={{
        title: 'Cài đặt',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>⚙️</Text>,
      }} />
    </Tabs>
  );
}
