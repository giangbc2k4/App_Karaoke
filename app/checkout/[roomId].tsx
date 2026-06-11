import { ItemImage } from '@/components/item-image';
import { PressButton } from '@/components/press-button';
import { C, F, R, S, shadow } from '@/constants/theme';
import { CATEGORY_LABELS, CATEGORY_ORDER, formatVND } from '@/data/items';
import { HourlyService, useStore } from '@/data/store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Dimensions, KeyboardAvoidingView, Modal, Platform, Animated as RNAnimated, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReAnimated, { Extrapolation, interpolate, interpolateColor, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SW = Dimensions.get('window').width;

function AnimNum({ value, style }: { value: number; style?: any }) {
  const a = useRef(new RNAnimated.Value(1)).current;
  useEffect(() => { a.setValue(1.2); RNAnimated.timing(a, { toValue: 1, duration: 200, useNativeDriver: true }).start(); }, [value]);
  return <RNAnimated.Text style={[style, { transform: [{ scale: a }] }]}>{value}</RNAnimated.Text>;
}

// Segmented counter bar — splits into rows of 12 max
function Counter({ total, remaining, onChange }: { total: number; remaining: number; onChange: (v: number) => void }) {
  const perRow = 12;
  const pw = Math.min(32, (SW - 120) / Math.min(total, perRow));

  // Split into rows
  const rows: number[][] = [];
  for (let i = 0; i < total; i += perRow) {
    rows.push(Array.from({ length: Math.min(perRow, total - i) }, (_, j) => i + j + 1));
  }

  return (
    <View style={ct.wrap}>
      {rows.map((row, ri) => (
        <View key={ri} style={ct.row}>
          {row.map((n, ci) => {
            const on = n <= remaining;
            const isFirst = ci === 0;
            const isLast = ci === row.length - 1;
            return (
              <TouchableOpacity key={n} activeOpacity={0.5}
                onPress={() => onChange(n === remaining ? remaining - 1 : n)}
                style={[ct.pill, { width: pw }, on ? ct.on : ct.off, isFirst && ct.first, isLast && ct.last]}
              >
                {pw > 16 && <Text style={[ct.pillTxt, on && ct.pillTxtOn]}>{n}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const ct = StyleSheet.create({
  wrap: { marginTop: S.sm, gap: 3 },
  row: { flexDirection: 'row', gap: 2, justifyContent: 'center' },
  pill: { height: 28, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  on: { backgroundColor: C.primary },
  off: { backgroundColor: '#e8eaed' },
  first: { borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  last: { borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  pillTxt: { fontSize: 10, fontWeight: '700', color: C.textHint },
  pillTxtOn: { color: C.textWhite },
});

// ── Swipe wrapper ──
const SWIPE_THRESHOLD = 50;

function SwipeItem({ onSwipeLeft, onSwipeRight, children }: { onSwipeLeft: () => void; onSwipeRight: () => void; children: React.ReactNode }) {
  const tx = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-10, 10])
    .onUpdate(e => { tx.value = Math.max(-80, Math.min(80, e.translationX)); })
    .onEnd(e => {
      if (e.translationX < -SWIPE_THRESHOLD) runOnJS(onSwipeLeft)();
      else if (e.translationX > SWIPE_THRESHOLD) runOnJS(onSwipeRight)();
      tx.value = withSpring(0, { damping: 15, stiffness: 200 });
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
    backgroundColor: interpolateColor(
      tx.value,
      [-80, -20, 0, 20, 80],
      ['#fce8e6', '#ffffff', '#ffffff', '#ffffff', '#e6f4ea'],
    ),
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(tx.value), [0, 30, 60], [0, 0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={{ position: 'relative', overflow: 'hidden', borderRadius: R.md, marginBottom: S.sm }}>
      {/* Hint labels behind card */}
      <View style={sw.hintWrap}>
        <ReAnimated.Text style={[sw.hintLeft, hintStyle]}>+1 ▸</ReAnimated.Text>
        <ReAnimated.Text style={[sw.hintRight, hintStyle]}>◂ −1</ReAnimated.Text>
      </View>
      <GestureDetector gesture={pan}>
        <ReAnimated.View style={animStyle}>
          {children}
        </ReAnimated.View>
      </GestureDetector>
    </View>
  );
}

const sw = StyleSheet.create({
  hintWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg },
  hintLeft: { fontSize: 13, fontWeight: '700', color: C.red },
  hintRight: { fontSize: 13, fontWeight: '700', color: C.green },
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
  const { rooms, updateRemaining, generateBill, setPendingBill, closeRoom, addItemQty, addCustomRoomItem, addService, updateService, removeService, addStaffName, priceTiers, staffNameHistory, updateRoomStartTime, updateItemPrice } = useStore();
  const router = useRouter();
  const [picker, setPicker] = useState<string | null>(null);
  const [addQtyItem, setAddQtyItem] = useState<string | null>(null);
  const [addQtyVal, setAddQtyVal] = useState('');
  const [showAddSvc, setShowAddSvc] = useState(false);
  const [svcStaffName, setSvcStaffName] = useState('');
  const [svcTierIdx, setSvcTierIdx] = useState(0);
  const [editHourly, setEditHourly] = useState(false);
  const [editH, setEditH] = useState('');
  const [editM, setEditM] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  // Edit price modal
  const [editPriceItem, setEditPriceItem] = useState<{ id: string; name: string; price: number; category: string } | null>(null);
  const [editPriceVal, setEditPriceVal] = useState('');
  const insets = useSafeAreaInsets();

  const room = rooms.find(r => r.id === roomId);

  // ALL hooks must be called before any early return (React rules of hooks)
  const grouped = useMemo(() => {
    if (!room) return [];
    return CATEGORY_ORDER.map(c => ({
      category: c, label: CATEGORY_LABELS[c],
      items: room.items.filter(i => i.category === c),
    })).filter(g => g.items.length > 0);
  }, [room?.items]);

  // Elapsed time for hourly services
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const startMs = room ? new Date(room.startTime || new Date().toISOString()).getTime() : Date.now();
  const elapsedMs = Math.max(0, now - startMs);
  const elapsedMin = Math.floor(elapsedMs / 60000);
  const elapsedSec = Math.floor(elapsedMs / 1000);
  const elapsedHrsDecimal = elapsedMs / 3600000;
  const elapsedHrsRound = Math.round(elapsedHrsDecimal * 1000) / 1000;
  const elapsedLabel = elapsedMin >= 60
    ? `${Math.floor(elapsedMin / 60)} giờ ${elapsedMin % 60} phút`
    : elapsedMin > 0
      ? `${elapsedMin} phút ${elapsedSec % 60}s`
      : `${elapsedSec}s`;

  // Service total
  const svcTotal = useMemo(() => {
    if (!room) return 0;
    return room.services.filter(sv => sv.time1).reduce((s, sv) => {
      const t1 = new Date(sv.time1!).getTime();
      const t2 = sv.time2 ? new Date(sv.time2).getTime() : now;
      const hrs = Math.max(0, t2 - t1) / 3600000;
      return s + Math.round(hrs * sv.price);
    }, 0);
  }, [room?.services, now]);

  const hourlyTotal = useMemo(() => !room ? 0 : room.items.filter(i => i.category === 'hourly').reduce((s, i) => s + Math.round(elapsedHrsDecimal * i.price), 0), [room?.items, elapsedHrsDecimal]);
  const itemsTotal = useMemo(() => !room ? 0 : room.items.filter(i => i.category !== 'hourly').reduce((s, i) => s + (i.defaultQty - i.remaining) * i.price, 0), [room?.items]);
  const total = hourlyTotal + itemsTotal + svcTotal;
  const count = useMemo(() => !room ? 0 : room.items.filter(i => i.category !== 'hourly').reduce((s, i) => s + (i.defaultQty - i.remaining), 0), [room?.items]);

  // Early return AFTER all hooks (React rules of hooks)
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

  const pd = picker ? room.items.find(i => i.id === picker) : null;

  // Format time HH:MM
  const fHM = (iso: string) => {
    const d = new Date(iso);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const handleAddService = () => {
    const serviceStart = new Date();
    const name = `Dịch vụ ${room.services.length + 1}`;
    const tier = priceTiers[svcTierIdx] || priceTiers[0];
    const svc: HourlyService = {
      id: `svc-${Date.now()}`,
      name,
      staffName: svcStaffName.trim(),
      price: tier.price,
      priceTier: tier.name,
      time1: serviceStart.toISOString(), // auto check-in
      time2: null,
    };
    addService(roomId!, svc);
    setNow(serviceStart.getTime());
    if (svcStaffName.trim()) addStaffName(svcStaffName.trim());
    setShowAddSvc(false);
    setSvcStaffName('');
    setSvcTierIdx(0);
  };

  const doBill = () => {
    const bill = generateBill(roomId!);
    if (!bill || (!bill.items.length && !(bill.services?.length))) { Alert.alert('Thông báo', 'Khách chưa dùng gì.'); return; }
    setPendingBill(bill);
    router.push({ pathname: '/bill', params: { roomId } });
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.hBtn}>
          <Text style={s.hBtnTxt}>← Quay lại</Text>
        </TouchableOpacity>
        <View style={s.hCenter}>
          <Text style={s.hKicker}>Đối soát</Text>
          <Text style={s.hTitle}>{room.name}</Text>
        </View>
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
          <Text style={[s.sumVal, s.sumMoney]}>{formatVND(total)}</Text>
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
              const isHourly = item.category === 'hourly';

              // ── Hourly service card (redesigned) ──
              if (isHourly) {
                const cost = Math.round(elapsedHrsDecimal * item.price);
                return (
                  <View key={item.id} style={[s.itemCard, shadow(1), s.hourlyCard]}>
                    {/* Header */}
                    <View style={s.hlyHeader}>
                      <Text style={s.hlyName}>{item.name}</Text>
                      <View style={s.hlyPriceRow}>
                        <Text style={s.hlyPrice}>Đơn giá: {formatVND(item.price)} đ/h</Text>
                        <TouchableOpacity onPress={() => {
                          setEditPriceItem({ id: item.id, name: item.name, price: item.price, category: item.category });
                          setEditPriceVal(item.price.toString());
                        }} activeOpacity={0.6}>
                          <Text style={s.editPriceBtn}>Sửa giá</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Times */}
                    <View style={s.hlyTimeRow}>
                      <View style={s.hlyTimeCol}>
                        <Text style={s.hlyTimeLabel}>Từ</Text>
                        <Text style={s.hlyTimeVal}>{fHM(room.startTime!)}</Text>
                      </View>
                      <View style={s.hlyTimeCol}>
                        <Text style={s.hlyTimeLabel}>Đến</Text>
                        <Text style={s.hlyTimeVal}>{fHM(new Date(now).toISOString())}</Text>
                      </View>
                    </View>

                    {/* Duration */}
                    <Text style={s.hlyDuration}>Tổng thời gian: {elapsedLabel}</Text>

                    {/* Bottom: edit + cost */}
                    <View style={s.hlyBottom}>
                      <TouchableOpacity onPress={() => {
                        const d = new Date(room.startTime!);
                        setEditH(d.getHours().toString().padStart(2, '0'));
                        setEditM(d.getMinutes().toString().padStart(2, '0'));
                        setEditHourly(true);
                      }}>
                        <Text style={s.hlyEditBtn}>Sửa giờ</Text>
                      </TouchableOpacity>
                      <Text style={s.hlyCost}>{formatVND(cost)}</Text>
                    </View>
                  </View>
                );
              }

              // ── Normal item card ──
              const isExtra = item.category === 'extra';
              const used = item.defaultQty - item.remaining;
              const has = used > 0;
              return (
                <SwipeItem
                  key={item.id}
                  onSwipeLeft={() => updateRemaining(roomId!, item.id, item.remaining - 1)}
                  onSwipeRight={() => updateRemaining(roomId!, item.id, item.remaining + 1)}
                >
                  <View style={[s.itemCard, shadow(1), has && s.itemCardUsed]}>
                    {/* Row: emoji + name + counter */}
                    <View style={s.itemRow}>
                      <ItemImage itemId={item.id} imageUri={item.imageUri} emoji={item.emoji} size={40} />
                      <View style={s.itemInfo}>
                        <Text style={s.itemName}>{item.name}</Text>
                        <View style={s.itemPriceRow}>
                          <Text style={s.itemPrice}>{formatVND(item.price)} / {item.unit}</Text>
                          <TouchableOpacity onPress={() => {
                            setEditPriceItem({ id: item.id, name: item.name, price: item.price, category: item.category });
                            setEditPriceVal(item.price.toString());
                          }} activeOpacity={0.6}>
                            <Text style={s.editPriceBtn}>Sửa giá</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {!isExtra && (
                        <TouchableOpacity style={[s.ctrBadge, has && s.ctrBadgeUsed]} onPress={() => setPicker(item.id)} activeOpacity={0.6}>
                          <Text style={s.ctrLabel}>Còn lại</Text>
                          <View style={s.ctrNumRow}>
                            <AnimNum value={item.remaining} style={[s.ctrNum, has && s.ctrNumUsed]} />
                            <Text style={s.ctrSlash}>/ {item.defaultQty}</Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Used info */}
                    {has && (
                      <View style={s.usedRow}>
                        <Text style={s.usedTxt}>Đã dùng: {used} {item.unit}</Text>
                        <Text style={s.usedAmt}>{formatVND(used * item.price)}</Text>
                      </View>
                    )}

                    {!isExtra && (
                      <>
                        <Counter total={item.defaultQty} remaining={item.remaining}
                          onChange={v => updateRemaining(roomId!, item.id, v)} />

                        <View style={s.quick}>
                          <TouchableOpacity style={s.quickBtn} onPress={() => updateRemaining(roomId!, item.id, 0)}>
                            <Text style={[s.quickTxt, { color: C.red }]}>Hết sạch</Text>
                          </TouchableOpacity>
                          <View style={s.usedBadge}>
                            <Text style={s.usedBadgeLabel}>Đã dùng</Text>
                            <Text style={s.usedBadgeNum}>{used}</Text>
                          </View>
                          <TouchableOpacity style={s.quickBtn} onPress={() => updateRemaining(roomId!, item.id, item.defaultQty)}>
                            <Text style={[s.quickTxt, { color: C.green }]}>Còn đủ</Text>
                          </TouchableOpacity>
                        </View>

                        <View style={s.addQtyRow}>
                          <TouchableOpacity style={s.addQtyBtn} onPress={() => addItemQty(roomId!, item.id, item.defaultQty)} activeOpacity={0.6}>
                            <Text style={s.addQtyTxt}>×2 ({item.defaultQty + item.defaultQty})</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={s.addQtyBtn} onPress={() => {
                            setAddQtyItem(item.id);
                            setAddQtyVal('');
                          }} activeOpacity={0.6}>
                            <Text style={s.addQtyTxt}>+N</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    )}
                  </View>
                </SwipeItem>
              );
            })}
          </View>
        ))}

        {/* ═══ STAFF SERVICES ═══ */}
        {room.services.map(svc => {
          const hasIn = !!svc.time1;
          const hasOut = !!svc.time2;
          const t1Ms = hasIn ? new Date(svc.time1!).getTime() : 0;
          const t2Ms = hasOut ? new Date(svc.time2!).getTime() : now;
          const svcElapsedMs = hasIn ? Math.max(0, t2Ms - t1Ms) : 0;
          const svcMin = Math.floor(svcElapsedMs / 60000);
          const svcSec = Math.floor(svcElapsedMs / 1000);
          const svcHrs = svcElapsedMs / 3600000;
          const svcCost = hasIn ? Math.round(svcHrs * svc.price) : 0;
          const svcTimeLabel = svcMin >= 60
            ? `${Math.floor(svcMin / 60)}h${(svcMin % 60).toString().padStart(2, '0')}`
            : svcMin > 0
              ? `${svcMin}p ${svcSec % 60}s`
              : `${svcSec}s`;

          const fDT = (iso: string) => {
            const d = new Date(iso);
            return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')} ${d.getHours()}h${d.getMinutes().toString().padStart(2, '0')}`;
          };

          return (
            <View key={svc.id} style={[s.itemCard, shadow(1), s.svcCard]}>
              <View style={s.itemRow}>
                <Text style={{ fontSize: 28 }}>👩‍💼</Text>
                <View style={s.itemInfo}>
                  <Text style={s.itemName}>{svc.name} ({svc.priceTier})</Text>
                  <Text style={s.svcStaff}>NV: {svc.staffName || '—'}</Text>
                  <Text style={s.itemPrice}>{formatVND(svc.price)} / giờ</Text>
                </View>
                {hasIn && (
                  <View style={s.hourlyBadge}>
                    <Text style={s.hourlyTime}>⏱ {svcTimeLabel}</Text>
                    <Text style={s.hourlyCost}>{formatVND(svcCost)}</Text>
                  </View>
                )}
              </View>

              {/* Time info */}
              {hasIn && (
                <View style={s.svcTimeRow}>
                  <Text style={s.svcTimeTxt}>Vào: {fDT(svc.time1!)}</Text>
                  {hasOut && <Text style={s.svcTimeTxt}>Ra: {fDT(svc.time2!)}</Text>}
                </View>
              )}

              {/* Actions */}
              <View style={s.svcActions}>
                {!hasIn && (
                  <TouchableOpacity style={s.svcActionBtn} onPress={() => {
                    const at = new Date();
                    updateService(roomId!, svc.id, { time1: at.toISOString() });
                    setNow(at.getTime());
                  }}>
                    <Text style={s.svcActionTxt}>🟢 Chốt vào ca</Text>
                  </TouchableOpacity>
                )}
                {hasIn && !hasOut && (
                  <TouchableOpacity style={[s.svcActionBtn, s.svcActionEnd]} onPress={() => {
                    const at = new Date();
                    updateService(roomId!, svc.id, { time2: at.toISOString() });
                    setNow(at.getTime());
                  }}>
                    <Text style={s.svcActionEndTxt}>🔴 Chốt kết thúc ca</Text>
                  </TouchableOpacity>
                )}
                {hasOut && (
                  <View style={s.svcDoneBadge}><Text style={s.svcDoneTxt}>✓ Đã chốt</Text></View>
                )}
                <TouchableOpacity onPress={() => {
                  Alert.alert('Xóa dịch vụ', `Xóa ${svc.name}?`, [
                    { text: 'Huỷ', style: 'cancel' },
                    { text: 'Xóa', style: 'destructive', onPress: () => removeService(roomId!, svc.id) },
                  ]);
                }}>
                  <Text style={{ color: C.red, fontWeight: '600' }}>🗑</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {room.services.length === 0 && (
          <View style={s.svcEmpty}>
            <Text style={s.svcEmptyTxt}>Chưa có TIP</Text>
          </View>
        )}

        <View style={s.extraActions}>
          <TouchableOpacity style={s.addItemBigBtn} onPress={() => {
            setNewItemName('');
            setNewItemQty('1');
            setNewItemPrice('');
            setShowAddItem(true);
          }} activeOpacity={0.6}>
            <Text style={s.addItemBigTxt}>Gọi thêm đồ hoặc TIP</Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.addItemBigBtn} onPress={() => setShowAddSvc(true)} activeOpacity={0.6}>
            <Text style={s.addItemBigTxt}>Nhân viên</Text>
            <Text style={s.addStaffSub}>Thêm nhân viên</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Add Custom Item Modal */}
      <Modal visible={showAddItem} transparent animationType="fade" onRequestClose={() => setShowAddItem(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.aqOverlay}>
          <TouchableOpacity style={s.aqBg} onPress={() => setShowAddItem(false)} activeOpacity={1} />
          <View style={[s.aqSheet, s.productSheet]}>
            <Text style={s.blueHintCenter}>Gọi thêm đồ hoặc TIP</Text>
            <Text style={s.aqTitle}>Thêm vào bill</Text>
            <Text style={s.aqSub}>Nhập thông tin sản phẩm phát sinh</Text>

            <Text style={s.svcLabel}>Tên sản phẩm</Text>
            <TextInput
              style={[s.aqInput, s.aqTextInput]}
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Rượu Vip,Trà chanh,Tip"
              placeholderTextColor={C.textHint}
            />

            <View style={s.formTwoCols}>
              <View style={{ flex: 1 }}>
                <Text style={s.svcLabel}>Số lượng</Text>
                <TextInput
                  style={s.aqInput}
                  value={newItemQty}
                  onChangeText={v => setNewItemQty(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={C.textHint}
                />
              </View>
              <View style={{ flex: 2 }}>
                <Text style={s.svcLabel}>Đơn giá (VNĐ)</Text>
                <TextInput
                  style={s.aqInput}
                  value={newItemPrice}
                  onChangeText={v => setNewItemPrice(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="200000"
                  placeholderTextColor={C.textHint}
                />
              </View>
            </View>

            <View style={s.aqActions}>
              <TouchableOpacity style={s.aqCancel} onPress={() => setShowAddItem(false)}>
                <Text style={s.aqCancelTxt}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.aqConfirm} onPress={() => {
                const name = newItemName.trim();
                const qty = parseInt(newItemQty) || 1;
                const price = parseInt(newItemPrice) || 0;
                if (!name) { Alert.alert('Lỗi', 'Nhập tên sản phẩm'); return; }
                if (price <= 0) { Alert.alert('Lỗi', 'Nhập đơn giá'); return; }
                addCustomRoomItem(roomId!, name, qty, price);
                setShowAddItem(false);
              }}>
                <Text style={s.aqConfirmTxt}>Thêm vào bill</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Service Modal */}
      <Modal visible={showAddSvc} transparent animationType="fade" onRequestClose={() => setShowAddSvc(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.aqOverlay}>
          <TouchableOpacity style={s.aqBg} onPress={() => setShowAddSvc(false)} activeOpacity={1} />
          <View style={[s.aqSheet, { maxWidth: 360 }]}>
            <Text style={s.aqTitle}>Thêm dịch vụ tiếp viên</Text>
            <Text style={s.aqSub}>Tên sẽ tự đặt: Dịch vụ {room.services.length + 1}</Text>

            <Text style={s.svcLabel}>Tên nhân viên</Text>
            <TextInput
              style={[s.aqInput, s.aqTextInput]}
              value={svcStaffName}
              onChangeText={setSvcStaffName}
              placeholder="VD: nhím, lan, hoa..."
              placeholderTextColor={C.textHint}
            />
            {/* Staff name suggestions */}
            {staffNameHistory.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.svcSuggestRow}>
                {staffNameHistory.map(n => (
                  <TouchableOpacity key={n} style={s.svcSuggestChip} onPress={() => setSvcStaffName(n)} activeOpacity={0.6}>
                    <Text style={s.svcSuggestTxt}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={s.svcLabel}>Chọn mức giá</Text>
            <View style={s.svcTierRow}>
              {priceTiers.map((t, i) => (
                <TouchableOpacity key={t.id}
                  style={[s.svcTierChip, i === svcTierIdx && s.svcTierActive]}
                  onPress={() => setSvcTierIdx(i)} activeOpacity={0.6}>
                  <Text style={[s.svcTierName, i === svcTierIdx && s.svcTierNameActive]}>{t.name}</Text>
                  <Text style={[s.svcTierPrice, i === svcTierIdx && s.svcTierNameActive]}>{formatVND(t.price)}/h</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.aqActions}>
              <TouchableOpacity style={s.aqCancel} onPress={() => setShowAddSvc(false)}>
                <Text style={s.aqCancelTxt}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.aqConfirm} onPress={handleAddService}>
                <Text style={s.aqConfirmTxt}>Thêm vào ca</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Time Modal */}
      <Modal visible={editHourly} transparent animationType="fade" onRequestClose={() => setEditHourly(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.aqOverlay}>
          <TouchableOpacity style={s.aqBg} onPress={() => setEditHourly(false)} activeOpacity={1} />
          <View style={s.aqSheet}>
            <Text style={s.aqTitle}>⏰ Sửa giờ vào</Text>
            <Text style={s.aqSub}>Nhập giờ và phút bắt đầu:</Text>
            <View style={s.editTimeRow}>
              <TextInput
                style={s.editTimeInput}
                value={editH}
                onChangeText={v => setEditH(v.replace(/[^0-9]/g, '').slice(0, 2))}
                keyboardType="number-pad"
                placeholder="HH"
                placeholderTextColor={C.textHint}
                maxLength={2}
              />
              <Text style={s.editTimeColon}>:</Text>
              <TextInput
                style={s.editTimeInput}
                value={editM}
                onChangeText={v => setEditM(v.replace(/[^0-9]/g, '').slice(0, 2))}
                keyboardType="number-pad"
                placeholder="MM"
                placeholderTextColor={C.textHint}
                maxLength={2}
              />
            </View>
            <View style={s.aqActions}>
              <TouchableOpacity style={s.aqCancel} onPress={() => setEditHourly(false)}>
                <Text style={s.aqCancelTxt}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.aqConfirm} onPress={() => {
                const h = parseInt(editH) || 0;
                const m = parseInt(editM) || 0;
                if (h >= 0 && h < 24 && m >= 0 && m < 60) {
                  const d = new Date(room.startTime!);
                  d.setHours(h, m, 0, 0);
                  updateRoomStartTime(roomId!, d.toISOString());
                  setEditHourly(false);
                } else {
                  Alert.alert('Lỗi', 'Giờ không hợp lệ');
                }
              }}>
                <Text style={s.aqConfirmTxt}>✓ Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Bottom */}
      <View style={[s.bottom, shadow(4), { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={s.botLabel}>Tổng tạm tính</Text>
          <Text style={s.botTotal}>{formatVND(total)}</Text>
        </View>
        <PressButton style={[s.billBtn, total === 0 && { opacity: 0.4 }]}
          onPress={doBill} disabled={total === 0}>
          <Text style={s.billBtnTxt}>Xuất bill →</Text>
        </PressButton>
      </View>

      {pd && <NumSheet max={pd.defaultQty} current={pd.remaining} name={`${pd.emoji} ${pd.name}`}
        onSelect={n => updateRemaining(roomId!, pd.id, n)} onClose={() => setPicker(null)} />}

      {/* Add Qty Modal */}
      <Modal visible={!!addQtyItem} transparent animationType="fade" onRequestClose={() => setAddQtyItem(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.aqOverlay}>
          <TouchableOpacity style={s.aqBg} onPress={() => setAddQtyItem(null)} activeOpacity={1} />
          <View style={s.aqSheet}>
            <Text style={s.aqTitle}>Thêm số lượng</Text>
            <Text style={s.aqSub}>Nhập số lượng cần thêm:</Text>
            <TextInput
              style={s.aqInput}
              value={addQtyVal}
              onChangeText={setAddQtyVal}
              keyboardType="number-pad"
              placeholder="VD: 3, 6, 12..."
              placeholderTextColor={C.textHint}
              autoFocus
            />
            <View style={s.aqActions}>
              <TouchableOpacity style={s.aqCancel} onPress={() => setAddQtyItem(null)}>
                <Text style={s.aqCancelTxt}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.aqConfirm} onPress={() => {
                const n = parseInt(addQtyVal);
                if (n > 0 && addQtyItem) {
                  addItemQty(roomId!, addQtyItem, n);
                  setAddQtyItem(null);
                } else {
                  Alert.alert('Lỗi', 'Nhập số lớn hơn 0');
                }
              }}>
                <Text style={s.aqConfirmTxt}>✓ Thêm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Price Modal */}
      <Modal visible={!!editPriceItem} transparent animationType="fade" onRequestClose={() => setEditPriceItem(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.aqOverlay}>
          <TouchableOpacity style={s.aqBg} onPress={() => setEditPriceItem(null)} activeOpacity={1} />
          <View style={s.aqSheet}>
            <Text style={s.aqTitle}>💰 Sửa giá</Text>
            <Text style={s.aqSub}>{editPriceItem?.name}</Text>
            <Text style={s.editPriceCurrentLabel}>Giá hiện tại: <Text style={s.editPriceCurrentVal}>{editPriceItem ? formatVND(editPriceItem.price) : ''}{editPriceItem?.category === 'hourly' ? ' /giờ' : ''}</Text></Text>
            <Text style={s.svcLabel}>Giá mới (VNĐ):</Text>
            <TextInput
              style={s.aqInput}
              value={editPriceVal}
              onChangeText={v => setEditPriceVal(v.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              placeholder="Nhập giá mới"
              placeholderTextColor={C.textHint}
              autoFocus
            />
            {editPriceVal ? <Text style={s.editPricePreview}>= {formatVND(parseInt(editPriceVal) || 0)}{editPriceItem?.category === 'hourly' ? ' /giờ' : ''}</Text> : null}
            <View style={s.aqActions}>
              <TouchableOpacity style={s.aqCancel} onPress={() => setEditPriceItem(null)}>
                <Text style={s.aqCancelTxt}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.aqConfirm} onPress={() => {
                const newPrice = parseInt(editPriceVal);
                if (!newPrice || newPrice <= 0) {
                  Alert.alert('Lỗi', 'Nhập giá hợp lệ (lớn hơn 0)');
                  return;
                }
                if (editPriceItem) {
                  updateItemPrice(editPriceItem.id, newPrice);
                }
                setEditPriceItem(null);
              }}>
                <Text style={s.aqConfirmTxt}>✓ Lưu & áp dụng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    backgroundColor: C.bg,
    paddingBottom: S.lg,
    paddingHorizontal: S.lg,
  },
  hBtn: {
    minWidth: 74,
    paddingVertical: S.sm,
    paddingHorizontal: S.sm,
    borderRadius: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.divider,
    alignItems: 'center',
  },
  hBtnTxt: { ...F.xs, fontWeight: '800', color: C.primary },
  hCenter: { flex: 1, alignItems: 'center', paddingHorizontal: S.sm },
  hKicker: { ...F.xs, color: C.textHint, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.8 },
  hTitle: { ...F.lg, fontWeight: '900', color: C.text, marginTop: 1 },

  // Summary
  summary: {
    flexDirection: 'row',
    backgroundColor: C.white,
    paddingVertical: S.lg,
    paddingHorizontal: S.lg,
    marginHorizontal: S.lg,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.divider,
    ...shadow(1),
  },
  sumItem: { flex: 1, alignItems: 'center' },
  sumVal: { ...F.xl, fontWeight: '900', color: C.primary },
  sumMoney: { color: C.red, fontSize: 22 },
  sumLabel: { ...F.xs, color: C.textSec, marginTop: 3, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  sumDivider: { width: 1, backgroundColor: C.divider, marginVertical: S.xs },

  // List
  scroll: { flex: 1 },
  list: { padding: S.lg },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.xs,
    paddingVertical: S.sm,
    marginBottom: S.xs,
    marginTop: S.lg,
  },
  catLabel: { ...F.sm, fontWeight: '900', color: C.text, textTransform: 'uppercase', letterSpacing: 0.7 },
  blueHintCenter: { ...F.xs, color: C.primary, fontWeight: '900', textAlign: 'center', marginBottom: S.xs },

  // Item card
  itemCard: {
    backgroundColor: C.white,
    borderRadius: R.lg,
    padding: S.lg,
    marginBottom: S.md,
    borderWidth: 1,
    borderColor: C.divider,
  },
  itemCardUsed: {
    borderColor: '#ffd48a',
    borderWidth: 1,
    backgroundColor: '#fffdf8',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  itemEmoji: { fontSize: 32, marginRight: S.md },
  itemInfo: { flex: 1 },
  itemName: { ...F.md, fontWeight: '600', color: C.text },
  itemPrice: { ...F.sm, color: C.textSec, marginTop: 2 },

  // Counter badge
  ctrBadge: {
    alignItems: 'center',
    backgroundColor: C.bgSoft,
    paddingHorizontal: S.md, paddingVertical: S.sm,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.divider,
    minWidth: 76,
  },
  ctrBadgeUsed: { backgroundColor: C.orangeBg },
  ctrLabel: { ...F.xs, color: C.textSec, fontWeight: '900', marginBottom: 1, textTransform: 'uppercase' },
  ctrNumRow: { flexDirection: 'row', alignItems: 'baseline' },
  ctrNum: { fontSize: 22, fontWeight: '800', color: C.green },
  ctrNumUsed: { color: C.orange },
  ctrSlash: { ...F.sm, color: C.textHint, marginLeft: 2 },

  // Used row
  usedRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginTop: S.md, paddingTop: S.md,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  usedTxt: { ...F.sm, color: C.orange, fontWeight: '800' },
  usedAmt: { ...F.sm, color: C.red, fontWeight: '900' },

  // Quick
  quick: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.sm, marginTop: S.md },
  quickBtn: { flex: 1, paddingVertical: S.sm, paddingHorizontal: S.sm, borderRadius: R.sm, backgroundColor: C.bgSoft, alignItems: 'center' },
  quickTxt: { ...F.xs, fontWeight: '900' },

  // Add qty
  addQtyRow: { flexDirection: 'row', justifyContent: 'center', gap: S.sm, marginTop: S.md, paddingTop: S.md, borderTopWidth: 1, borderTopColor: C.divider },
  addQtyBtn: { flex: 1, backgroundColor: C.primaryLight, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm, borderWidth: 1, borderColor: C.primary + '30', alignItems: 'center' },
  addQtyTxt: { ...F.xs, fontWeight: '900', color: C.primary },
  usedBadge: { alignItems: 'center', borderWidth: 1.5, borderColor: C.primary, borderRadius: R.sm, paddingHorizontal: S.lg, paddingVertical: S.xs },
  usedBadgeLabel: { ...F.xs, color: C.primary, fontWeight: '600' },
  usedBadgeNum: { fontSize: 20, fontWeight: '800', color: C.primary },

  // Bottom
  bottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white,
    paddingHorizontal: S.lg, paddingTop: S.md, paddingVertical: S.md,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  botLabel: { ...F.xs, color: C.textSec, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.6 },
  botTotal: { fontSize: 22, lineHeight: 28, fontWeight: '900', color: C.red },
  billBtn: { backgroundColor: C.primary, paddingHorizontal: S.xl, paddingVertical: S.lg, borderRadius: R.md, minWidth: 132, alignItems: 'center' },
  billBtnTxt: { ...F.sm, fontWeight: '900', color: C.textWhite },

  // Hourly service (redesigned)
  hourlyCard: { borderColor: '#d7c3ff', borderWidth: 1, backgroundColor: C.white },
  hlyHeader: { marginBottom: S.sm },
  hlyName: { ...F.lg, fontWeight: '700', color: '#5e35b1' },
  hlyPriceRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: 2 },
  hlyPrice: { ...F.sm, fontWeight: '600', color: '#e91e63' },
  hlyTimeRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: S.sm },
  hlyTimeCol: { alignItems: 'center' },
  hlyTimeLabel: { ...F.xs, color: '#7c4dff', fontWeight: '600' },
  hlyTimeVal: { fontSize: 26, fontWeight: '800', color: '#311b92' },
  hlyDuration: { ...F.md, fontWeight: '700', color: '#5e35b1', textAlign: 'center', marginBottom: S.sm },
  hlyBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: S.sm, borderTopWidth: 1, borderTopColor: '#d1c4e9' },
  hlyEditBtn: { ...F.sm, fontWeight: '600', color: '#1a73e8', textDecorationLine: 'underline' },
  hlyCost: { ...F.xl, fontWeight: '800', color: '#e91e63' },
  // still used by service cards
  hourlyBadge: { alignItems: 'center', backgroundColor: '#ede7f6', paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.lg },
  hourlyTime: { ...F.sm, fontWeight: '700', color: '#7c4dff' },
  hourlyCost: { ...F.lg, fontWeight: '800', color: '#7c4dff', marginTop: 1 },

  // Edit time
  editTimeRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: S.sm, marginBottom: S.sm },
  editTimeInput: { backgroundColor: C.bg, borderWidth: 1.5, borderColor: '#7c4dff', borderRadius: R.sm, padding: S.md, width: 80, ...F.xl, fontWeight: '800', color: '#311b92', textAlign: 'center' },
  editTimeColon: { fontSize: 28, fontWeight: '800', color: '#7c4dff' },

  // Add Qty Modal
  aqOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  aqBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  aqSheet: { backgroundColor: C.white, borderRadius: R.lg, padding: S.lg, width: '88%', maxWidth: 360 },
  productSheet: { width: '86%', maxWidth: 360 },
  aqTitle: { ...F.lg, fontWeight: '900', color: C.text, textAlign: 'center' },
  aqSub: { ...F.sm, color: C.textSec, textAlign: 'center', marginTop: S.xs, marginBottom: S.lg, fontWeight: '600' },
  aqInput: {
    backgroundColor: C.bgSoft,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: R.sm,
    paddingHorizontal: S.md,
    paddingVertical: S.md,
    ...F.lg,
    fontWeight: '700',
    color: C.text,
    textAlign: 'center',
    minHeight: 52,
  },
  aqTextInput: { textAlign: 'left', ...F.md },
  formTwoCols: { flexDirection: 'row', gap: S.sm, marginTop: S.sm },
  aqActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: S.lg, gap: S.sm },
  aqCancel: { flex: 1, minHeight: 52, paddingHorizontal: S.md, paddingVertical: S.md, borderRadius: R.sm, backgroundColor: C.bgSoft, alignItems: 'center', justifyContent: 'center' },
  aqCancelTxt: { ...F.sm, fontWeight: '900', color: C.textSec },
  aqConfirm: { flex: 1.4, minHeight: 52, paddingHorizontal: S.md, paddingVertical: S.md, borderRadius: R.sm, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  aqConfirmTxt: { ...F.sm, fontWeight: '900', color: C.textWhite, textAlign: 'center' },

  // Staff Services
  svcCard: { borderColor: '#ffc7d8', borderWidth: 1, backgroundColor: C.white },
  svcStaff: { ...F.sm, fontWeight: '600', color: '#e91e63', fontStyle: 'italic' },
  svcTimeRow: { flexDirection: 'row', gap: S.lg, marginTop: S.sm, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: '#f8bbd0' },
  svcTimeTxt: { ...F.xs, color: '#c2185b', fontWeight: '500' },
  svcActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.md, marginTop: S.sm, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: '#f8bbd0' },
  svcActionBtn: { backgroundColor: '#4caf50', paddingHorizontal: S.lg, paddingVertical: S.sm, borderRadius: R.sm },
  svcActionTxt: { ...F.sm, fontWeight: '700', color: C.textWhite },
  svcActionEnd: { backgroundColor: '#f44336' },
  svcActionEndTxt: { ...F.sm, fontWeight: '700', color: C.textWhite },
  svcDoneBadge: { backgroundColor: '#e8f5e9', paddingHorizontal: S.lg, paddingVertical: S.sm, borderRadius: R.sm },
  svcDoneTxt: { ...F.sm, fontWeight: '700', color: '#4caf50' },
  svcEmpty: { alignItems: 'center', padding: S.lg, marginBottom: S.sm },
  svcEmptyTxt: { ...F.sm, color: C.textHint, fontWeight: '600' },
  svcLabel: { ...F.xs, fontWeight: '900', color: C.textSec, marginTop: S.md, marginBottom: S.xs, textTransform: 'uppercase', letterSpacing: 0.6 },
  svcSuggestRow: { flexDirection: 'row', marginTop: S.xs, maxHeight: 36 },
  svcSuggestChip: { backgroundColor: '#e8f0fe', paddingHorizontal: S.md, paddingVertical: S.xs, borderRadius: 16, marginRight: S.xs },
  svcSuggestTxt: { ...F.sm, color: C.primary, fontWeight: '500' },
  svcTierRow: { flexDirection: 'row', gap: S.sm },
  svcTierChip: { flex: 1, alignItems: 'center', padding: S.sm, borderRadius: R.sm, borderWidth: 1.5, borderColor: C.divider, backgroundColor: C.bg },
  svcTierActive: { borderColor: '#e91e63', backgroundColor: '#fce4ec' },
  svcTierName: { ...F.sm, fontWeight: '700', color: C.textSec },
  svcTierNameActive: { color: '#e91e63' },
  svcTierPrice: { ...F.xs, color: C.textHint, marginTop: 2 },

  // Add custom item button
  extraActions: { gap: S.sm, marginTop: S.sm, marginBottom: S.sm },
  addItemBigBtn: { alignItems: 'center', padding: S.lg, marginTop: S.sm, marginBottom: S.sm, borderWidth: 1.5, borderColor: C.primary, borderRadius: R.lg, borderStyle: 'dashed', backgroundColor: C.primaryLight },
  addItemBigTxt: { ...F.sm, fontWeight: '900', color: C.primary, textAlign: 'center' },
  addStaffSub: { ...F.xs, color: C.textSec, fontWeight: '800', marginTop: 3, textAlign: 'center' },

  // Edit Price
  itemPriceRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: 2 },
  editPriceBtn: { ...F.xs, fontWeight: '700', color: C.primary, textDecorationLine: 'underline', paddingVertical: 2, paddingHorizontal: S.xs },
  editPriceCurrentLabel: { ...F.sm, color: C.textSec, textAlign: 'center', marginTop: S.sm },
  editPriceCurrentVal: { fontWeight: '700', color: C.red },
  editPricePreview: { ...F.md, fontWeight: '700', color: C.green, textAlign: 'center', marginTop: S.xs },
});
