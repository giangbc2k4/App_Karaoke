import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, BillHistoryEntry } from '@/data/store';
import { formatVND } from '@/data/items';
import { C, S, F, R, shadow } from '@/constants/theme';

export default function HistoryScreen() {
  const { billHistory, clearHistory } = useStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const fD = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const fT = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const duration = (start: string, end: string) => {
    const m = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 60000);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}p` : `${m} phút`;
  };

  const shareBill = async (bill: BillHistoryEntry) => {
    const lines = [
      '════════════════════════════',
      '         KARAOKE BILL',
      '════════════════════════════',
      `  ${bill.roomName}  •  ${fD(bill.closedAt)}`,
      `  ${fT(bill.startTime)} → ${fT(bill.endTime)}`,
      '────────────────────────────',
      ...bill.items.map(i => `  ${i.emoji} ${i.name} ×${i.consumed} = ${formatVND(i.total)}`),
      '────────────────────────────',
      `  TỔNG: ${formatVND(bill.grandTotal)}`,
      '════════════════════════════',
    ];
    await Share.share({ message: lines.join('\n') });
  };

  const handleClear = () => {
    Alert.alert('Xoá lịch sử', 'Xoá tất cả lịch sử bill?', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: clearHistory },
    ]);
  };

  // Today's revenue
  const today = new Date().toDateString();
  const todayBills = billHistory.filter(b => new Date(b.closedAt).toDateString() === today);
  const todayRevenue = todayBills.reduce((s, b) => s + b.grandTotal, 0);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <View>
          <Text style={s.title}>Lịch sử bill</Text>
          <Text style={s.sub}>{billHistory.length} hoá đơn</Text>
        </View>
        {billHistory.length > 0 && (
          <TouchableOpacity onPress={handleClear} style={s.clearBtn}>
            <Text style={s.clearTxt}>🗑 Xoá hết</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Today summary */}
      {todayBills.length > 0 && (
        <View style={s.todaySummary}>
          <View style={s.todayItem}>
            <Text style={s.todayNum}>{todayBills.length}</Text>
            <Text style={s.todayLabel}>Bill hôm nay</Text>
          </View>
          <View style={s.todayDivider} />
          <View style={s.todayItem}>
            <Text style={[s.todayNum, { color: C.green }]}>{formatVND(todayRevenue)}</Text>
            <Text style={s.todayLabel}>Doanh thu</Text>
          </View>
        </View>
      )}

      {billHistory.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>📋</Text>
          <Text style={s.emptyTitle}>Chưa có bill nào</Text>
          <Text style={s.emptyDesc}>Khi hoàn tất thanh toán phòng, bill sẽ tự động lưu tại đây</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
          {billHistory.map(bill => {
            const isExpanded = expanded === bill.id;
            return (
              <TouchableOpacity
                key={bill.id}
                style={[s.card, shadow(1)]}
                onPress={() => setExpanded(isExpanded ? null : bill.id)}
                activeOpacity={0.7}
              >
                {/* Card header */}
                <View style={s.cardTop}>
                  <View style={s.cardIconWrap}>
                    <Text style={s.cardIcon}>🎤</Text>
                  </View>
                  <View style={s.cardInfo}>
                    <Text style={s.cardRoom}>{bill.roomName}</Text>
                    <Text style={s.cardDate}>{fD(bill.closedAt)} • {fT(bill.startTime)} → {fT(bill.endTime)}</Text>
                  </View>
                  <View style={s.cardTotal}>
                    <Text style={s.cardAmount}>{formatVND(bill.grandTotal)}</Text>
                    <Text style={s.cardDuration}>{duration(bill.startTime, bill.endTime)}</Text>
                  </View>
                </View>

                {/* Expanded detail */}
                {isExpanded && (
                  <View style={s.detail}>
                    <View style={s.detailDivider} />

                    {/* Items */}
                    {bill.items.map((item, idx) => (
                      <View key={idx} style={s.detailRow}>
                        <Text style={s.detailName}>{item.name}</Text>
                        <Text style={s.detailQty}>×{item.consumed}</Text>
                        <Text style={s.detailAmt}>{formatVND(item.total)}</Text>
                      </View>
                    ))}

                    {/* Total */}
                    <View style={s.detailTotal}>
                      <Text style={s.detailTotalLabel}>Tổng cộng</Text>
                      <Text style={s.detailTotalAmt}>{formatVND(bill.grandTotal)}</Text>
                    </View>

                    {/* Share button */}
                    <TouchableOpacity style={s.shareBtn} onPress={() => shareBill(bill)} activeOpacity={0.7}>
                      <Text style={s.shareTxt}>📤 Chia sẻ bill này</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Expand indicator */}
                <Text style={s.expand}>{isExpanded ? '▲ Thu gọn' : '▼ Xem chi tiết'}</Text>
              </TouchableOpacity>
            );
          })}
          <View style={{ height: S.xxl }} />
        </ScrollView>
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  title: { ...F.xl, fontWeight: '700', color: C.text },
  sub: { ...F.sm, color: C.textSec, marginTop: S.xs },
  clearBtn: { paddingVertical: S.sm, paddingHorizontal: S.md },
  clearTxt: { ...F.sm, color: C.red, fontWeight: '600' },

  // Today summary
  todaySummary: {
    flexDirection: 'row',
    backgroundColor: C.white,
    marginHorizontal: S.md,
    marginTop: S.md,
    borderRadius: R.md,
    padding: S.lg,
    borderWidth: 1,
    borderColor: C.divider,
  },
  todayItem: { flex: 1, alignItems: 'center' },
  todayNum: { ...F.xl, fontWeight: '800', color: C.primary },
  todayLabel: { ...F.xs, color: C.textSec, marginTop: 2 },
  todayDivider: { width: 1, backgroundColor: C.divider },

  // Empty state
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: S.xxl },
  emptyIcon: { fontSize: 56, marginBottom: S.lg },
  emptyTitle: { ...F.lg, fontWeight: '600', color: C.text, marginBottom: S.sm },
  emptyDesc: { ...F.md, color: C.textSec, textAlign: 'center', lineHeight: 22 },

  // List
  list: { padding: S.md },

  // Card
  card: {
    backgroundColor: C.white,
    borderRadius: R.md,
    padding: S.lg,
    marginBottom: S.md,
    borderWidth: 1,
    borderColor: C.divider,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.primaryLight,
    justifyContent: 'center', alignItems: 'center',
    marginRight: S.md,
  },
  cardIcon: { fontSize: 20 },
  cardInfo: { flex: 1 },
  cardRoom: { ...F.md, fontWeight: '600', color: C.text },
  cardDate: { ...F.xs, color: C.textSec, marginTop: 2 },
  cardTotal: { alignItems: 'flex-end' },
  cardAmount: { ...F.lg, fontWeight: '700', color: C.red },
  cardDuration: { ...F.xs, color: C.textHint, marginTop: 2 },

  // Detail
  detail: { marginTop: S.md },
  detailDivider: { borderTopWidth: 1, borderTopColor: C.divider, marginBottom: S.md },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: S.xs },
  detailEmoji: { fontSize: 18, width: 28 },
  detailName: { ...F.sm, color: C.text, flex: 1 },
  detailQty: { ...F.sm, color: C.textSec, fontWeight: '600', width: 36, textAlign: 'center' },
  detailAmt: { ...F.sm, color: C.text, fontWeight: '600', width: 80, textAlign: 'right' },

  detailTotal: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingTop: S.md, marginTop: S.sm,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  detailTotalLabel: { ...F.md, fontWeight: '700', color: C.text },
  detailTotalAmt: { ...F.md, fontWeight: '700', color: C.red },

  shareBtn: {
    marginTop: S.md,
    backgroundColor: C.primaryLight,
    paddingVertical: S.md,
    borderRadius: R.sm,
    alignItems: 'center',
  },
  shareTxt: { ...F.sm, fontWeight: '600', color: C.primary },

  expand: { ...F.xs, color: C.textHint, textAlign: 'center', marginTop: S.md },
});
