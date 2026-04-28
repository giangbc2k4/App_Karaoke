import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useStore } from '@/data/store';
import { C, S, F, R, shadow } from '@/constants/theme';

export default function RoomsScreen() {
  const { rooms, openRoom } = useStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const avail = rooms.filter(r => r.status === 'available').length;
  const occ = rooms.filter(r => r.status === 'occupied').length;

  const press = (id: string) => {
    const r = rooms.find(x => x.id === id)!;
    if (r.status === 'available') {
      Alert.alert('Mở phòng', `Mở ${r.name} và bày đồ?`, [
        { text: 'Huỷ', style: 'cancel' },
        { text: 'Mở phòng', onPress: () => openRoom(id) },
      ]);
    } else {
      router.push(`/checkout/${id}`);
    }
  };

  const time = (t?: string) => {
    if (!t) return '';
    const m = Math.floor((Date.now() - new Date(t).getTime()) / 60000);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}p` : `${m} phút`;
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <Text style={s.title}>Quản lý phòng</Text>
        <View style={s.badges}>
          <View style={[s.badge, { backgroundColor: C.greenBg }]}>
            <View style={[s.dot, { backgroundColor: C.green }]} />
            <Text style={[s.badgeText, { color: C.green }]}>{avail} trống</Text>
          </View>
          <View style={[s.badge, { backgroundColor: C.orangeBg }]}>
            <View style={[s.dot, { backgroundColor: C.orange }]} />
            <Text style={[s.badgeText, { color: C.orange }]}>{occ} đang dùng</Text>
          </View>
        </View>
      </View>

      {/* Room grid */}
      <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
        {rooms.map(room => {
          const active = room.status === 'occupied';
          return (
            <TouchableOpacity
              key={room.id}
              style={[s.card, shadow(2), active && s.cardActive]}
              onPress={() => press(room.id)}
              activeOpacity={0.7}
            >
              {/* Room icon */}
              <View style={[s.iconWrap, { backgroundColor: active ? C.orangeBg : C.primaryLight }]}>
                <Text style={s.icon}>{room.name.includes('VIP') ? '👑' : '🎤'}</Text>
              </View>

              <Text style={s.roomName}>{room.name}</Text>

              {active ? (
                <>
                  <View style={[s.statusPill, { backgroundColor: C.orange }]}>
                    <Text style={s.statusText}>Đang dùng</Text>
                  </View>
                  <Text style={s.timeText}>⏱ {time(room.startTime)}</Text>
                  <Text style={s.goText}>Đối soát →</Text>
                </>
              ) : (
                <View style={[s.statusPill, { backgroundColor: C.green }]}>
                  <Text style={s.statusText}>Trống</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.white,
    paddingBottom: S.lg,
    paddingHorizontal: S.xl,
    borderBottomWidth: 1,
    borderBottomColor: C.divider,
  },
  title: { ...F.xl, fontWeight: '700', color: C.text },
  badges: { flexDirection: 'row', gap: S.sm, marginTop: S.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: S.xs, paddingHorizontal: S.md, paddingVertical: S.xs, borderRadius: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeText: { ...F.sm, fontWeight: '600' },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: S.md,
    gap: S.md,
  },
  card: {
    width: '47.5%',
    backgroundColor: C.white,
    borderRadius: R.md,
    padding: S.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.divider,
  },
  cardActive: {
    borderColor: C.orange,
    borderWidth: 1.5,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: S.sm,
  },
  icon: { fontSize: 24 },
  roomName: { ...F.lg, fontWeight: '700', color: C.text, marginBottom: S.sm },
  statusPill: { paddingHorizontal: S.md, paddingVertical: 3, borderRadius: 10 },
  statusText: { ...F.xs, fontWeight: '600', color: C.textWhite },
  timeText: { ...F.sm, color: C.orange, fontWeight: '600', marginTop: S.sm },
  goText: { ...F.xs, color: C.primary, fontWeight: '600', marginTop: S.xs },
});
