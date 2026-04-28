import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Animated as RNAnimated, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '@/data/store';
import { CATEGORY_ORDER, CATEGORY_LABELS, formatVND } from '@/data/items';
import { ItemImage } from '@/components/item-image';
import { C, S, F, R, shadow } from '@/constants/theme';

const SW = Dimensions.get('window').width;

function AnimNum({ value, style }: { value: number; style?: any }) {
  const a = useRef(new RNAnimated.Value(1)).current;
  useEffect(() => { a.setValue(1.2); RNAnimated.timing(a, { toValue: 1, duration: 200, useNativeDriver: true }).start(); }, [value]);
  return <RNAnimated.Text style={[style, { transform: [{ scale: a }] }]}>{value}</RNAnimated.Text>;
}

// Segmented counter bar
function Counter({ total, remaining, onChange }: { total: number; remaining: number; onChange: (v: number) => void }) {
  const pw = Math.min(28, (SW - 120) / total);
  return (
    <View style={ct.row}>
      {Array.from({ length: total }).map((_, i) => {
        const n = i + 1;
        const on = n <= remaining;
        return (
          <TouchableOpacity key={i} activeOpacity={0.5}
            onPress={() => onChange(n === remaining ? remaining - 1 : n)}
            style={[ct.pill, { width: pw }, on ? ct.on : ct.off, i === 0 && ct.first, i === total - 1 && ct.last]}
          >
            {pw > 18 && <Text style={[ct.pillTxt, on && ct.pillTxtOn]}>{n}</Text>}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const ct = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2, justifyContent: 'center', marginTop: S.sm },
  pill: { height: 28, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  on: { backgroundColor: C.primary },
  off: { backgroundColor: '#e8eaed' },
  first: { borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  last: { borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  pillTxt: { fontSize: 10, fontWeight: '700', color: C.textHint },
  pillTxtOn: { color: C.textWhite },
});

// Number picker bottom sheet
function NumSheet({ max, current, name, onSelect, onClose }: { max: number; current: number; name: string; onSelect: (n: number) => void; onClose: () => void }) {
  return (
    <View style={ns.overlay}>
      <TouchableOpacity style={ns.bg} onPress={onClose} activeOpacity={1} />
      <View style={ns.sheet}>
        <View style={ns.handle} />
        <Text style={ns.title}>{name}</Text>
        <Text style={ns.sub}>Chọn số CÒN LẠI trong phòng</Text>
        <View style={ns.grid}>
          {Array.from({ length: max + 1 }, (_, i) => i).map(n => (
            <TouchableOpacity key={n}
              style={[ns.btn, n === current && ns.btnActive]}
              onPress={() => { onSelect(n); onClose(); }} activeOpacity={0.6}>
              <Text style={[ns.btnTxt, n === current && ns.btnTxtActive, n === 0 && { color: C.red }]}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}
const ns = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 100 },
  bg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: S.xl, paddingBottom: 40 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.divider, alignSelf: 'center', marginBottom: S.lg },
  title: { ...F.lg, fontWeight: '700', color: C.text, textAlign: 'center' },
  sub: { ...F.sm, color: C.textSec, textAlign: 'center', marginTop: S.xs, marginBottom: S.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, justifyContent: 'center' },
  btn: { width: 52, height: 52, borderRadius: R.md, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: C.divider },
  btnActive: { backgroundColor: C.primary, borderColor: C.primary },
  btnTxt: { ...F.lg, fontWeight: '700', color: C.text },
  btnTxtActive: { color: C.textWhite },
});

export default function CheckoutScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const { rooms, updateRemaining, generateBill, closeRoom } = useStore();
  const router = useRouter();
  const [picker, setPicker] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const room = rooms.find(r => r.id === roomId);
  if (!room || room.status !== 'occupied') {
    return (
      <View style={s.emptyC}>
        <Text style={s.emptyT}>Phòng chưa mở</Text>
        <TouchableOpacity style={s.emptyBtn} onPress={() => router.back()}>
          <Text style={s.emptyBtnT}>← Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const grouped = useMemo(() => CATEGORY_ORDER.map(c => ({
    category: c, label: CATEGORY_LABELS[c],
    items: room.items.filter(i => i.category === c),
  })).filter(g => g.items.length > 0), [room.items]);

  const total = useMemo(() => room.items.reduce((s, i) => s + (i.defaultQty - i.remaining) * i.price, 0), [room.items]);
  const count = useMemo(() => room.items.reduce((s, i) => s + (i.defaultQty - i.remaining), 0), [room.items]);
  const pd = picker ? room.items.find(i => i.id === picker) : null;

  const doBill = () => {
    const bill = generateBill(roomId!);
    if (!bill || !bill.items.length) { Alert.alert('Thông báo', 'Khách chưa dùng gì.'); return; }
    router.push({ pathname: '/bill', params: { billData: JSON.stringify(bill), roomId } });
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.hBtn}>
          <Text style={s.hBtnTxt}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={s.hTitle}>{room.name}</Text>
        <TouchableOpacity onPress={() => Alert.alert('Reset', 'Đặt lại tất cả?', [
          { text: 'Huỷ', style: 'cancel' },
          { text: 'Reset', onPress: () => room.items.forEach(i => updateRemaining(roomId!, i.id, i.defaultQty)) },
        ])} style={s.hBtn}>
          <Text style={[s.hBtnTxt, { color: C.red }]}>↻ Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={s.summary}>
        <View style={s.sumItem}>
          <Text style={s.sumVal}>{count}</Text>
          <Text style={s.sumLabel}>Món đã dùng</Text>
        </View>
        <View style={s.sumDivider} />
        <View style={s.sumItem}>
          <Text style={[s.sumVal, { color: C.red }]}>{formatVND(total)}</Text>
          <Text style={s.sumLabel}>Tạm tính</Text>
        </View>
      </View>

      {/* Items */}
      <ScrollView style={s.scroll} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
        {grouped.map(g => (
          <View key={g.category}>
            <View style={s.catHeader}>
              <Text style={s.catLabel}>{g.label}</Text>
            </View>
            {g.items.map(item => {
              const used = item.defaultQty - item.remaining;
              const has = used > 0;
              return (
                <View key={item.id} style={[s.itemCard, shadow(1), has && s.itemCardUsed]}>
                  {/* Row: emoji + name + counter */}
                  <View style={s.itemRow}>
                    <ItemImage itemId={item.id} imageUri={item.imageUri} emoji={item.emoji} size={40} />
                    <View style={s.itemInfo}>
                      <Text style={s.itemName}>{item.name}</Text>
                      <Text style={s.itemPrice}>{formatVND(item.price)} / {item.unit}</Text>
                    </View>

                    {/* Counter badge — tap to open numpad */}
                    <TouchableOpacity style={[s.ctrBadge, has && s.ctrBadgeUsed]} onPress={() => setPicker(item.id)} activeOpacity={0.6}>
                      <AnimNum value={item.remaining} style={[s.ctrNum, has && s.ctrNumUsed]} />
                      <Text style={s.ctrSlash}>/ {item.defaultQty}</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Used info */}
                  {has && (
                    <View style={s.usedRow}>
                      <Text style={s.usedTxt}>Đã dùng: {used} {item.unit}</Text>
                      <Text style={s.usedAmt}>{formatVND(used * item.price)}</Text>
                    </View>
                  )}

                  {/* Segment bar */}
                  <Counter total={item.defaultQty} remaining={item.remaining}
                    onChange={v => updateRemaining(roomId!, item.id, v)} />

                  {/* Quick actions */}
                  <View style={s.quick}>
                    <TouchableOpacity style={s.quickBtn} onPress={() => updateRemaining(roomId!, item.id, 0)}>
                      <Text style={[s.quickTxt, { color: C.red }]}>Hết sạch</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.quickBtn} onPress={() => updateRemaining(roomId!, item.id, item.defaultQty)}>
                      <Text style={[s.quickTxt, { color: C.green }]}>Còn đủ</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom */}
      <View style={[s.bottom, shadow(4), { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={s.botLabel}>Tổng tạm tính</Text>
          <Text style={s.botTotal}>{formatVND(total)}</Text>
        </View>
        <TouchableOpacity style={[s.billBtn, total === 0 && { opacity: 0.4 }]}
          onPress={doBill} disabled={total === 0} activeOpacity={0.7}>
          <Text style={s.billBtnTxt}>Xuất bill →</Text>
        </TouchableOpacity>
      </View>

      {pd && <NumSheet max={pd.defaultQty} current={pd.remaining} name={`${pd.emoji} ${pd.name}`}
        onSelect={n => updateRemaining(roomId!, pd.id, n)} onClose={() => setPicker(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  emptyC: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  emptyT: { ...F.md, color: C.textSec },
  emptyBtn: { marginTop: S.lg, paddingHorizontal: S.xl, paddingVertical: S.md, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.divider },
  emptyBtnT: { ...F.md, color: C.primary, fontWeight: '600' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white,
    paddingBottom: S.md,
    paddingHorizontal: S.lg,
    borderBottomWidth: 1,
    borderBottomColor: C.divider,
  },
  hBtn: { paddingVertical: S.sm, paddingHorizontal: S.sm },
  hBtnTxt: { ...F.sm, fontWeight: '600', color: C.primary },
  hTitle: { ...F.lg, fontWeight: '700', color: C.text },

  // Summary
  summary: {
    flexDirection: 'row',
    backgroundColor: C.white,
    paddingVertical: S.md,
    paddingHorizontal: S.xl,
    borderBottomWidth: 1,
    borderBottomColor: C.divider,
  },
  sumItem: { flex: 1, alignItems: 'center' },
  sumVal: { ...F.xl, fontWeight: '800', color: C.primary },
  sumLabel: { ...F.xs, color: C.textSec, marginTop: 2 },
  sumDivider: { width: 1, backgroundColor: C.divider, marginVertical: S.xs },

  // List
  scroll: { flex: 1 },
  list: { padding: S.md },
  catHeader: {
    backgroundColor: C.primaryLight,
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
    borderRadius: R.sm,
    marginBottom: S.sm,
    marginTop: S.md,
  },
  catLabel: { ...F.sm, fontWeight: '700', color: C.primary, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Item card
  itemCard: {
    backgroundColor: C.white,
    borderRadius: R.md,
    padding: S.lg,
    marginBottom: S.sm,
    borderWidth: 1,
    borderColor: C.divider,
  },
  itemCardUsed: {
    borderColor: C.orange,
    borderWidth: 1,
    backgroundColor: '#fffbf5',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  itemEmoji: { fontSize: 32, marginRight: S.md },
  itemInfo: { flex: 1 },
  itemName: { ...F.md, fontWeight: '600', color: C.text },
  itemPrice: { ...F.sm, color: C.textSec, marginTop: 2 },

  // Counter badge
  ctrBadge: {
    flexDirection: 'row', alignItems: 'baseline',
    backgroundColor: C.bg,
    paddingHorizontal: S.md, paddingVertical: S.sm,
    borderRadius: R.sm, borderWidth: 1, borderColor: C.divider,
  },
  ctrBadgeUsed: { backgroundColor: C.orangeBg, borderColor: C.orange },
  ctrNum: { fontSize: 22, fontWeight: '800', color: C.green },
  ctrNumUsed: { color: C.orange },
  ctrSlash: { ...F.sm, color: C.textHint, marginLeft: 2 },

  // Used row
  usedRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginTop: S.sm, paddingTop: S.sm,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  usedTxt: { ...F.sm, color: C.orange, fontWeight: '500' },
  usedAmt: { ...F.sm, color: C.red, fontWeight: '700' },

  // Quick
  quick: { flexDirection: 'row', justifyContent: 'center', gap: S.xl, marginTop: S.sm },
  quickBtn: { paddingVertical: S.xs, paddingHorizontal: S.md },
  quickTxt: { ...F.sm, fontWeight: '600' },

  // Bottom
  bottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white,
    paddingHorizontal: S.xl, paddingVertical: S.md,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  botLabel: { ...F.xs, color: C.textSec },
  botTotal: { ...F.xl, fontWeight: '800', color: C.red },
  billBtn: { backgroundColor: C.primary, paddingHorizontal: S.xl, paddingVertical: S.lg, borderRadius: R.md },
  billBtnTxt: { ...F.md, fontWeight: '700', color: C.textWhite },
});
