import { C, F, R, S, shadow } from '@/constants/theme';
import { formatVND } from '@/data/items';
import { BillData, useStore } from '@/data/store';
import { getTemplateById } from '@/data/bill-templates';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import React, { useMemo, useState, useCallback } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

export default function BillScreen() {
  const { billData, roomId } = useLocalSearchParams<{ billData: string; roomId: string }>();
  const { closeRoom, rooms, updateRemaining, selectedTemplateId, storeInfo } = useStore();
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const insets = useSafeAreaInsets();
  const [focusKey, setFocusKey] = useState(0);

  // Force re-render when screen regains focus (e.g. after changing template in Settings)
  useFocusEffect(
    useCallback(() => {
      setFocusKey(n => n + 1);
    }, [])
  );

  const room = rooms.find(r => r.id === roomId);
  let init: BillData;
  try { init = JSON.parse(billData || '{}'); } catch { return <View style={s.c}><Text style={s.err}>Không có dữ liệu</Text></View>; }

  const bill = useMemo(() => {
    if (!room || room.status !== 'occupied') return init;
    const items = room.items.map(i => ({
      id: i.id, name: i.name, emoji: i.emoji, unit: i.unit,
      initial: i.defaultQty, remaining: i.remaining,
      consumed: i.defaultQty - i.remaining,
      price: i.price, total: (i.defaultQty - i.remaining) * i.price,
    })).filter(i => i.consumed > 0);
    return {
      roomName: room.name,
      startTime: init.startTime || room.startTime || new Date().toISOString(),
      endTime: new Date().toISOString(),
      items, grandTotal: items.reduce((s, i) => s + i.total, 0),
    };
  }, [room, init]);

  const fT = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const edit = (item: any, d: number) => {
    if (!room) return;
    const ri = room.items.find(i => i.id === item.id);
    if (!ri) return;
    updateRemaining(roomId!, item.id, ri.defaultQty - Math.max(0, Math.min(ri.defaultQty, item.consumed + d)));
  };

  // Always get the LATEST template
  const template = getTemplateById(selectedTemplateId);
  const getHtml = () => {
    const tmpl = getTemplateById(selectedTemplateId);
    return tmpl.renderHtml(bill, storeInfo);
  };

  // Export to PDF
  const exportPDF = async () => {
    try {
      setExporting(true);
      const html = getHtml();
      const { uri } = await Print.printToFileAsync({ html, width: 226, height: 600 });
      await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (e: any) {
      Alert.alert('Lỗi', 'Không thể xuất PDF: ' + (e.message || e));
    } finally {
      setExporting(false);
    }
  };

  // Print directly
  const doPrint = async () => {
    try {
      await Print.printAsync({ html: getHtml(), width: 226, height: 600 });
    } catch (e: any) {
      if (e.message !== 'Cancelled') Alert.alert('Lỗi', 'Không thể in: ' + (e.message || e));
    }
  };

  const done = () => Alert.alert('Hoàn tất', `Đóng ${bill.roomName} và thanh toán ${formatVND(bill.grandTotal)}?`, [
    { text: 'Huỷ', style: 'cancel' },
    { text: 'Hoàn tất', onPress: () => { if (roomId) closeRoom(roomId); router.dismissAll(); } },
  ]);

  // HTML for WebView preview — same template the user selected
  const previewHtml = getHtml();

  return (
    <View style={s.c}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.hBtn}>
          <Text style={s.hBtnTxt}>← Sửa lại</Text>
        </TouchableOpacity>
        <Text style={s.hTitle}>Hoá đơn</Text>
        <View style={s.hActions}>
          <TouchableOpacity onPress={doPrint} style={s.hActionBtn} activeOpacity={0.6}>
            <Text style={s.hActionIcon}>🖨️</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={exportPDF} style={s.hActionBtn} activeOpacity={0.6} disabled={exporting}>
            {exporting ? <ActivityIndicator size="small" color={C.primary} /> : <Text style={s.hActionIcon}>📄</Text>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Template indicator */}
      <View style={s.tmplBar}>
        <Text style={s.tmplTxt}>
          {template.previewEmoji} Mẫu: <Text style={s.tmplName}>{template.name}</Text>
        </Text>
        <Text style={s.hintTxt}>💡 Nhấn món để chỉnh SL</Text>
      </View>

      {/* Bill preview — rendered from selected HTML template */}
      <View style={s.previewWrap}>
        <WebView
          key={`bill-${selectedTemplateId}-${focusKey}`}
          source={{ html: previewHtml }}
          style={s.webview}
          scrollEnabled={true}
          scalesPageToFit={false}
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Edit items overlay - tap item name in bottom list */}
      {bill.items.length > 0 && (
        <View style={s.editBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.editScroll}>
            {bill.items.map((item: any, idx: number) => (
              <View key={idx} style={s.editChip}>
                <Text style={s.editChipName} numberOfLines={1}>{item.name}</Text>
                <View style={s.editChipControls}>
                  <TouchableOpacity onPress={() => edit(item, -1)} style={s.editChipBtn}>
                    <Text style={s.editChipMinus}>−</Text>
                  </TouchableOpacity>
                  <Text style={s.editChipQty}>{item.consumed}</Text>
                  <TouchableOpacity onPress={() => edit(item, 1)} style={s.editChipBtn}>
                    <Text style={s.editChipPlus}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Bottom bar */}
      <View style={[s.bot, shadow(4), { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={s.botLabel}>Tổng thanh toán</Text>
          <Text style={s.botTotal}>{formatVND(bill.grandTotal)}</Text>
        </View>
        <View style={s.botActions}>
          <TouchableOpacity style={s.pdfBtn} onPress={exportPDF} activeOpacity={0.7} disabled={exporting}>
            {exporting ? <ActivityIndicator size="small" color={C.primary} /> : <Text style={s.pdfBtnTxt}>📄 PDF</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={s.doneBtn} onPress={done} activeOpacity={0.7}>
            <Text style={s.doneTxt}>Hoàn tất ✓</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: C.bg },
  err: { ...F.md, color: C.textSec, textAlign: 'center', marginTop: 100 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white,
    paddingBottom: S.md, paddingHorizontal: S.lg,
    borderBottomWidth: 1, borderBottomColor: C.divider,
  },
  hBtn: { paddingVertical: S.sm },
  hBtnTxt: { ...F.sm, fontWeight: '600', color: C.primary },
  hTitle: { ...F.lg, fontWeight: '700', color: C.text },
  hActions: { flexDirection: 'row', gap: S.xs },
  hActionBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  hActionIcon: { fontSize: 16 },

  // Template bar
  tmplBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: C.primaryLight, paddingVertical: S.sm, paddingHorizontal: S.lg,
  },
  tmplTxt: { ...F.xs, color: C.textSec },
  tmplName: { fontWeight: '700', color: C.primary },
  hintTxt: { ...F.xs, color: C.primary },

  // WebView preview
  previewWrap: {
    flex: 1,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    paddingHorizontal: S.lg,
    paddingTop: S.md,
  },
  webview: {
    width: 302, // ~80mm @ screen PPI
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 4,
  },

  // Edit bar
  editBar: {
    backgroundColor: C.white,
    borderTopWidth: 1, borderTopColor: C.divider,
    paddingVertical: S.sm,
  },
  editScroll: { paddingHorizontal: S.md, gap: S.sm },
  editChip: {
    backgroundColor: C.bg, borderRadius: R.sm, borderWidth: 1, borderColor: C.divider,
    paddingHorizontal: S.md, paddingVertical: S.xs,
    flexDirection: 'row', alignItems: 'center', gap: S.sm,
  },
  editChipName: { ...F.xs, color: C.text, fontWeight: '500', maxWidth: 80 },
  editChipControls: { flexDirection: 'row', alignItems: 'center', gap: S.xs },
  editChipBtn: {
    width: 26, height: 26, borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
  },
  editChipMinus: { fontSize: 16, fontWeight: '800', color: C.red },
  editChipPlus: { fontSize: 16, fontWeight: '800', color: C.green },
  editChipQty: { ...F.sm, fontWeight: '700', color: C.text, minWidth: 16, textAlign: 'center' },

  // Bottom bar
  bot: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white,
    paddingHorizontal: S.xl, paddingVertical: S.md,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  botLabel: { ...F.xs, color: C.textSec },
  botTotal: { ...F.xl, fontWeight: '800', color: C.red },
  botActions: { flexDirection: 'row', gap: S.sm },
  pdfBtn: {
    paddingHorizontal: S.lg, paddingVertical: S.lg, borderRadius: R.md,
    borderWidth: 1.5, borderColor: C.primary, backgroundColor: C.primaryLight,
  },
  pdfBtnTxt: { ...F.sm, fontWeight: '700', color: C.primary },
  doneBtn: { backgroundColor: C.green, paddingHorizontal: S.lg, paddingVertical: S.lg, borderRadius: R.md },
  doneTxt: { ...F.sm, fontWeight: '700', color: C.textWhite },
});
