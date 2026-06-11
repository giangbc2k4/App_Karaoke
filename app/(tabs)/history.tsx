import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Share, Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useStore, BillHistoryEntry } from '@/data/store';
import { formatVND } from '@/data/items';
import { BILL_PREVIEW_WIDTH, getTemplateById, renderBillPreviewHtml } from '@/data/bill-templates';
import { C, S, F, R, shadow } from '@/constants/theme';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

export default function HistoryScreen() {
  const { billHistory, clearHistory, selectedTemplateId, storeInfo, qrCodes, selectedQrId } = useStore();
  const [previewBill, setPreviewBill] = useState<BillHistoryEntry | null>(null);
  const [exporting, setExporting] = useState(false);
  const insets = useSafeAreaInsets();

  const fD = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const fT = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const durationMin = (start: string, end: string) => Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 60000));
  const duration = (start: string, end: string) => {
    const m = durationMin(start, end);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}p` : `${m} phút`;
  };

  const grouped = useMemo(() => {
    const map = new Map<string, BillHistoryEntry[]>();
    billHistory.forEach(bill => {
      const key = fD(bill.closedAt);
      map.set(key, [...(map.get(key) || []), bill]);
    });
    return Array.from(map.entries()).map(([date, bills]) => ({
      date,
      bills,
      totalMin: bills.reduce((sum, bill) => sum + durationMin(bill.startTime, bill.endTime), 0),
      rooms: new Set(bills.map(bill => bill.roomName)).size,
    }));
  }, [billHistory]);

  const shareBill = async (bill: BillHistoryEntry) => {
    const lines = [
      'KARAOKE BILL',
      `${bill.roomName} - ${fD(bill.closedAt)}`,
      `${fT(bill.startTime)} -> ${fT(bill.endTime)}`,
      ...bill.items.map(i => `${i.name} x${i.consumed}: ${formatVND(i.total)}`),
      `Tổng: ${formatVND(bill.grandTotal - (bill.discount || 0))}`,
    ];
    await Share.share({ message: lines.join('\n') });
  };

  const handleClear = () => {
    Alert.alert('Xóa lịch sử', 'Xóa tất cả lịch sử bill?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: clearHistory },
    ]);
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <Text style={s.brand}>Karaoke Manager</Text>
        {billHistory.length > 0 && (
          <TouchableOpacity onPress={handleClear} style={s.clearBtn}>
            <Text style={s.clearTxt}>Xóa hết</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Phiên hoạt động</Text>
        <Text style={s.sub}>Dữ liệu được nhóm theo ngày để kiểm tra lịch sử và doanh thu.</Text>

        {billHistory.length === 0 ? (
          <View style={[s.empty, shadow(1)]}>
            <Text style={s.emptyIcon}>▢</Text>
            <Text style={s.emptyTitle}>Chưa có phiên nào</Text>
            <Text style={s.emptyDesc}>Khi hoàn tất thanh toán phòng, lịch sử sẽ tự động lưu tại đây.</Text>
          </View>
        ) : grouped.map(group => (
          <View key={group.date} style={[s.dayPanel, shadow(1)]}>
            <View style={s.dayHead}>
              <Text style={s.dayTitle}>Ngày {group.date}</Text>
              <View style={s.dayMeta}>
                <Text style={s.dayMetaTxt}>{group.bills.length} phiên</Text>
                <Text style={s.dayMetaTxt}>{group.rooms} phòng</Text>
                <Text style={s.timePill}>{durationLabel(group.totalMin)}</Text>
              </View>
            </View>

            {group.bills.map((bill, index) => (
              <TouchableOpacity key={bill.id} style={[s.sessionCard, index > 0 && { marginTop: S.md }]} onPress={() => setPreviewBill(bill)} activeOpacity={0.7}>
                <View style={s.sessionHead}>
                  <View style={s.roomMark}>
                    <Text style={s.roomMarkTxt}>RM</Text>
                  </View>
                  <View style={s.sessionTitleBlock}>
                    <Text style={s.chatId}>{bill.roomName}</Text>
                    <Text style={s.chatSub}>Chat ID: {bill.id.split('-')[0]}</Text>
                  </View>
                  <Text style={s.timePill}>{duration(bill.startTime, bill.endTime)}</Text>
                </View>
                <View style={s.mobileRows}>
                  <View style={s.infoLine}>
                    <Text style={s.infoLabel}>Bắt đầu</Text>
                    <Text style={s.infoValue}>{fT(bill.startTime)} · {fD(bill.startTime)}</Text>
                  </View>
                  <View style={s.infoLine}>
                    <Text style={s.infoLabel}>Kết thúc</Text>
                    <Text style={s.infoValue}>{fT(bill.endTime)} · {fD(bill.endTime)}</Text>
                  </View>
                  <View style={s.infoLine}>
                    <Text style={s.infoLabel}>Số phút</Text>
                    <Text style={s.infoValue}>{durationMin(bill.startTime, bill.endTime)}</Text>
                  </View>
                  <View style={s.infoLine}>
                    <Text style={s.infoLabel}>Trạng thái</Text>
                    <Text style={s.status}>AUTO_CLOSED</Text>
                  </View>
                  <View style={s.totalLine}>
                    <Text style={s.infoLabel}>Tổng thanh toán</Text>
                    <Text style={s.totalValue}>{formatVND(bill.grandTotal - (bill.discount || 0))}</Text>
                  </View>
                </View>
                <View style={s.actions}>
                  <TouchableOpacity onPress={() => setPreviewBill(bill)} style={s.actionBtn}>
                    <Text style={s.actionTxt}>Xem hóa đơn</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => shareBill(bill)} style={s.actionBtn}>
                    <Text style={s.actionTxt}>Chia sẻ</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal visible={!!previewBill} animationType="slide" onRequestClose={() => setPreviewBill(null)}>
        {previewBill && (
          <View style={[s.modalContainer, { paddingTop: Math.max(insets.top, 12) }]}>
            <View style={s.modalHeader}>
              <TouchableOpacity onPress={() => setPreviewBill(null)} style={s.modalCloseBtn}>
                <Text style={s.modalCloseTxt}>Đóng</Text>
              </TouchableOpacity>
              <Text style={s.modalTitle}>{previewBill.roomName}</Text>
              <View style={s.modalBtnRow}>
                <TouchableOpacity onPress={async () => {
                  try {
                    const tmpl = getTemplateById(selectedTemplateId);
                    const qrUri = qrCodes.find(q => q.id === selectedQrId)?.imageUri;
                    await Print.printAsync({ html: tmpl.renderHtml(previewBill, storeInfo, qrUri), width: 226 });
                  } catch (e: any) {
                    if (e.message !== 'Cancelled') Alert.alert('Lỗi', e.message);
                  }
                }} style={s.modalActionBtn} activeOpacity={0.6}>
                  <Text style={s.modalActionIcon}>P</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={async () => {
                  try {
                    setExporting(true);
                    const tmpl = getTemplateById(selectedTemplateId);
                    const qrUri = qrCodes.find(q => q.id === selectedQrId)?.imageUri;
                    const { uri } = await Print.printToFileAsync({ html: tmpl.renderHtml(previewBill, storeInfo, qrUri), width: 226 });
                    await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
                  } catch (e: any) {
                    Alert.alert('Lỗi', e.message);
                  } finally {
                    setExporting(false);
                  }
                }} style={s.modalActionBtn} activeOpacity={0.6} disabled={exporting}>
                  {exporting ? <ActivityIndicator size="small" color={C.primary} /> : <Text style={s.modalActionIcon}>S</Text>}
                </TouchableOpacity>
              </View>
            </View>
            <View style={s.previewWrap}>
              <WebView
                source={{ html: (() => {
                  const tmpl = getTemplateById(selectedTemplateId);
                  const qrUri = qrCodes.find(q => q.id === selectedQrId)?.imageUri;
                  return renderBillPreviewHtml(tmpl.renderHtml(previewBill, storeInfo, qrUri));
                })() }}
                style={s.webview}
                scrollEnabled
                scalesPageToFit={false}
                showsVerticalScrollIndicator={false}
              />
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

function durationLabel(totalMin: number) {
  if (totalMin >= 60) return `${Math.floor(totalMin / 60)}H ${totalMin % 60}P`;
  return `${totalMin}P`;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.bg,
    paddingBottom: S.md,
    paddingHorizontal: S.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { ...F.lg, fontWeight: '800', color: C.text },
  clearBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: S.md, paddingVertical: S.sm, backgroundColor: C.white },
  clearTxt: { ...F.xs, color: C.red, fontWeight: '800' },
  content: { paddingHorizontal: S.lg, paddingTop: S.lg, paddingBottom: S.xxl },
  title: { ...F.xxl, fontWeight: '900', color: C.text },
  sub: { ...F.md, color: C.textSec, marginTop: S.xs, marginBottom: S.xl },
  empty: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.divider, padding: S.xxl, alignItems: 'center' },
  emptyIcon: { fontSize: 34, color: C.textHint, marginBottom: S.md },
  emptyTitle: { ...F.lg, fontWeight: '800', color: C.text },
  emptyDesc: { ...F.sm, color: C.textSec, textAlign: 'center', marginTop: S.xs },
  dayPanel: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.divider, overflow: 'hidden', marginBottom: S.xl },
  dayHead: { gap: S.md, padding: S.lg, borderBottomWidth: 1, borderBottomColor: C.divider },
  dayTitle: { ...F.lg, fontWeight: '900', color: C.text },
  dayMeta: { flexDirection: 'row', alignItems: 'center', gap: S.sm, flexWrap: 'wrap' },
  dayMetaTxt: { ...F.sm, color: C.textSec, fontWeight: '700' },
  timePill: { ...F.xs, color: '#b35b00', fontWeight: '900', backgroundColor: C.orangeBg, paddingHorizontal: S.sm, paddingVertical: 4, borderRadius: 999 },
  sessionCard: { margin: S.md, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.divider, overflow: 'hidden' },
  sessionHead: { flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.lg, backgroundColor: C.bgSoft },
  roomMark: { width: 42, height: 42, borderRadius: 8, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  roomMarkTxt: { ...F.xs, color: C.primary, fontWeight: '900' },
  sessionTitleBlock: { flex: 1 },
  chatId: { ...F.md, fontWeight: '800', color: C.text },
  chatSub: { ...F.xs, color: C.textHint, fontWeight: '700', marginTop: 1 },
  mobileRows: { paddingHorizontal: S.lg, paddingTop: S.md },
  infoLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.divider, gap: S.md },
  totalLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: S.md, gap: S.md },
  infoLabel: { ...F.xs, color: C.textSec, fontWeight: '900', letterSpacing: 0.7, textTransform: 'uppercase' },
  infoValue: { ...F.sm, color: C.text, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  totalValue: { ...F.md, color: C.red, fontWeight: '900', textAlign: 'right', flexShrink: 1 },
  status: { alignSelf: 'flex-start', ...F.xs, color: C.text, fontWeight: '900', backgroundColor: '#eef2f7', paddingHorizontal: S.sm, paddingVertical: 3, borderRadius: 4 },
  actions: { flexDirection: 'row', gap: S.sm, padding: S.md, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.divider },
  actionBtn: { flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: S.md, paddingVertical: S.md, backgroundColor: C.white, alignItems: 'center' },
  actionTxt: { ...F.xs, color: C.primary, fontWeight: '800' },
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.white, paddingHorizontal: S.lg, paddingVertical: S.md, borderBottomWidth: 1, borderBottomColor: C.divider },
  modalCloseBtn: { paddingVertical: S.sm },
  modalCloseTxt: { ...F.sm, fontWeight: '800', color: C.primary },
  modalTitle: { ...F.md, fontWeight: '900', color: C.text },
  modalBtnRow: { flexDirection: 'row', gap: S.xs },
  modalActionBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center' },
  modalActionIcon: { ...F.sm, color: C.primary, fontWeight: '900' },
  previewWrap: { flex: 1, backgroundColor: C.bg, alignItems: 'center', paddingHorizontal: S.lg, paddingTop: S.md },
  webview: { width: BILL_PREVIEW_WIDTH, flex: 1, backgroundColor: C.white, borderRadius: 4 },
});
