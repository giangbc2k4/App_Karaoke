import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { PressButton } from '@/components/press-button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useStore } from '@/data/store';
import { C, S, F, R, shadow } from '@/constants/theme';

function StatCard({ icon, label, value, tone, meta }: { icon: string; label: string; value: string | number; tone: 'green' | 'blue'; meta: string }) {
  const palette = {
    green: { fg: C.green, bg: C.greenBg },
    blue: { fg: C.primary, bg: C.primaryLight },
  }[tone];

  return (
    <View style={[s.statCard, shadow(1)]}>
      <View style={[s.statIcon, { backgroundColor: palette.bg }]}>
        <Text style={[s.statIconTxt, { color: palette.fg }]}>{icon}</Text>
      </View>
      <Text style={[s.statMeta, { color: palette.fg }]}>{meta}</Text>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, { color: palette.fg }]}>{value}</Text>
    </View>
  );
}

export default function RoomsScreen() {
  const { rooms, openRoom } = useStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const avail = rooms.filter(r => r.status === 'available').length;
  const occ = rooms.filter(r => r.status === 'occupied').length;
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const press = (id: string) => {
    const room = rooms.find(x => x.id === id)!;
    if (room.status === 'available') {
      Alert.alert('Mở phòng', `Mở ${room.name} và bày đồ?`, [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Mở phòng', onPress: () => openRoom(id) },
      ]);
    } else {
      router.push(`/checkout/${id}`);
    }
  };

  const time = (t?: string) => {
    if (!t) return 'Chưa mở';
    const m = Math.max(0, Math.floor((Date.now() - new Date(t).getTime()) / 60000));
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}p` : `${m} phút`;
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <View>
          <Text style={s.brand}>Karaoke Manager</Text>
          <Text style={s.brandSub}>Mobile Room Manager</Text>
        </View>
        <View style={s.avatar}>
          <Text style={s.avatarTxt}>H</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <Text style={s.welcome}>Chào mừng trở lại,</Text>
          <Text style={s.title}>{today}</Text>
        </View>

        <View style={s.stats}>
          <StatCard icon="◉" label="Đang hoạt động" value={occ.toString().padStart(2, '0')} tone="green" meta="ONLINE" />
          <StatCard icon="□" label="Phòng trống" value={avail.toString().padStart(2, '0')} tone="blue" meta="AVAILABLE" />
        </View>

        <View style={s.listBlock}>
          <View style={s.panelHead}>
            <Text style={s.panelTitle}>Danh sách phòng</Text>
            <Text style={s.panelCount}>{rooms.length} phòng</Text>
          </View>
          {rooms.map(room => {
            const active = room.status === 'occupied';
            return (
              <TouchableOpacity
                key={room.id}
                style={[s.roomCard, shadow(1)]}
                onPress={() => press(room.id)}
                activeOpacity={0.65}
              >
                <View style={s.roomTop}>
                  <View style={[s.roomIcon, { backgroundColor: active ? C.orangeBg : C.primaryLight }]}>
                    <Text style={[s.roomIconTxt, { color: active ? C.orange : C.primary }]}>{room.name.includes('VIP') ? 'VIP' : 'RM'}</Text>
                  </View>
                  <View style={s.roomInfo}>
                    <Text style={s.roomName}>{room.name}</Text>
                    <Text style={s.roomId}>{room.id}</Text>
                  </View>
                  <View style={[s.statusPill, { backgroundColor: active ? C.greenBg : C.bgSoft }]}>
                    <View style={[s.dot, { backgroundColor: active ? C.green : C.textHint }]} />
                    <Text style={[s.statusText, { color: active ? C.green : C.textSec }]}>{active ? 'ACTIVE' : 'IDLE'}</Text>
                  </View>
                </View>
                <View style={s.roomBottom}>
                  <View>
                    <Text style={s.metaLabel}>THỜI GIAN</Text>
                    <Text style={s.rowText}>{time(room.startTime)}</Text>
                  </View>
                  <PressButton style={[s.actionBtn, active && s.actionBtnActive]} onPress={() => press(room.id)}>
                    <Text style={[s.actionTxt, active && s.actionTxtActive]}>{active ? 'Đối soát' : 'Mở'}</Text>
                  </PressButton>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.bg,
    paddingBottom: S.md,
    paddingHorizontal: S.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { ...F.lg, fontWeight: '800', color: C.text },
  brandSub: { ...F.xs, fontWeight: '800', color: C.textHint, textTransform: 'uppercase', letterSpacing: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  avatarTxt: { ...F.sm, color: C.white, fontWeight: '800' },
  content: { paddingHorizontal: S.lg, paddingBottom: S.xxl },
  hero: { paddingTop: S.lg, paddingBottom: S.lg },
  welcome: { ...F.md, color: C.textSec, marginBottom: S.xs },
  title: { ...F.xxl, fontWeight: '900', color: C.text },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginBottom: S.xl },
  statCard: {
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 138,
    backgroundColor: C.white,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.divider,
    padding: S.md,
    minHeight: 120,
  },
  statIcon: { width: 50, height: 50, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: S.md },
  statIconTxt: { fontSize: 18, fontWeight: '900' },
  statMeta: { ...F.xs, fontWeight: '900', textAlign: 'right', marginTop: -58, marginBottom: 38, letterSpacing: 1 },
  statLabel: { ...F.sm, color: C.textSec, fontWeight: '700' },
  statValue: { ...F.xxl, fontWeight: '900', marginTop: 2 },
  listBlock: { gap: S.md },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: S.xs },
  panelTitle: { ...F.lg, color: C.text, fontWeight: '800' },
  panelCount: { ...F.sm, color: C.textSec },
  roomCard: {
    backgroundColor: C.white,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.divider,
    padding: S.lg,
  },
  roomTop: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  roomInfo: { flex: 1 },
  roomIcon: { width: 42, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  roomIconTxt: { ...F.xs, fontWeight: '900' },
  roomName: { ...F.md, color: C.text, fontWeight: '800' },
  roomId: { ...F.xs, color: C.textHint, marginTop: 1 },
  statusPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: S.xs, paddingHorizontal: S.sm, paddingVertical: 5, borderRadius: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { ...F.xs, fontWeight: '900' },
  roomBottom: { marginTop: S.lg, paddingTop: S.md, borderTopWidth: 1, borderTopColor: C.divider, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaLabel: { ...F.xs, color: C.textHint, fontWeight: '900', letterSpacing: 0.8 },
  rowText: { ...F.sm, color: C.textSec, fontWeight: '700', marginTop: 2 },
  actionBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: S.xl, paddingVertical: S.md, backgroundColor: C.white, minWidth: 96, alignItems: 'center' },
  actionBtnActive: { borderColor: C.primary, backgroundColor: C.primaryLight },
  actionTxt: { ...F.xs, color: C.textSec, fontWeight: '800' },
  actionTxtActive: { color: C.primary },
});
