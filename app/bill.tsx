import { C, F, R, S, shadow } from '@/constants/theme';
import { formatVND } from '@/data/items';
import { BillData, PaymentInfo, PaymentMethod, useStore } from '@/data/store';
import { BILL_PREVIEW_WIDTH, getTemplateById, renderBillPreviewHtml } from '@/data/bill-templates';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import React, { useMemo, useState, useCallback } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { PressButton } from '@/components/press-button';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

export default function BillScreen() {
  const { billData, roomId } = useLocalSearchParams<{ billData: string; roomId: string }>();
  const { closeRoom, rooms, updateRemaining, generateBill, pendingBill, selectedTemplateId, storeInfo, qrCodes, selectedQrId, setSelectedQr } = useStore();
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const insets = useSafeAreaInsets();
  const [focusKey, setFocusKey] = useState(0);
  const [billQrId, setBillQrId] = useState<string | null>(selectedQrId);
  const [discount, setDiscount] = useState(0);
  const [discountText, setDiscountText] = useState('');
  const [paymentAction, setPaymentAction] = useState<'close' | 'printClose' | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('unpaid');
  const [transferText, setTransferText] = useState('');
  const [cashText, setCashText] = useState('');
  const [paymentAccount, setPaymentAccount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [lastPaymentInput, setLastPaymentInput] = useState<'transfer' | 'cash'>('transfer');

  // Force re-render when screen regains focus (e.g. after changing template in Settings)
  useFocusEffect(
    useCallback(() => {
      setFocusKey(n => n + 1);
    }, [])
  );

  let init: BillData | null = null;
  let parseError = false;
  try {
    init = billData ? JSON.parse(billData) : null;
  } catch {
    parseError = true;
  }

  const bill = useMemo(() => {
    if (pendingBill) return pendingBill;
    if (roomId) {
      const freshBill = generateBill(roomId);
      if (freshBill) return freshBill;
    }
    if (init) return init;
    return { roomName: '', startTime: '', endTime: '', items: [], grandTotal: 0 } as BillData;
  }, [pendingBill, roomId, init, generateBill]);

  if (parseError || (!pendingBill && !init && !roomId)) return <View style={s.c}><Text style={s.err}>Không có dữ liệu</Text></View>;

  const fT = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const edit = (item: any, d: number) => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;
    const ri = room.items.find(i => i.id === item.id);
    if (!ri) return;
    updateRemaining(roomId!, item.id, ri.defaultQty - Math.max(0, Math.min(ri.defaultQty, item.consumed + d)));
  };

  // Active QR image URI
  const activeQrUri = qrCodes.find(q => q.id === billQrId)?.imageUri;
  const appliedDiscount = Math.min(discount, bill.grandTotal);
  const payableTotal = Math.max(0, bill.grandTotal - appliedDiscount);

  // Always get the LATEST template
  const template = getTemplateById(selectedTemplateId);
  const getHtml = (payment?: PaymentInfo) => {
    const tmpl = getTemplateById(selectedTemplateId);
    return tmpl.renderHtml({ ...bill, discount: appliedDiscount, payment }, storeInfo, activeQrUri);
  };

  const parseMoney = (value: string) => parseInt(value.replace(/\D/g, ''), 10) || 0;
  const clampMoney = (value: number) => Math.max(0, Math.min(value, payableTotal));
  const transferAmount = paymentMethod === 'transfer'
    ? payableTotal
    : paymentMethod === 'mixed'
      ? clampMoney(lastPaymentInput === 'cash' ? payableTotal - parseMoney(cashText) : parseMoney(transferText))
      : 0;
  const cashAmount = paymentMethod === 'cash'
    ? payableTotal
    : paymentMethod === 'mixed'
      ? clampMoney(lastPaymentInput === 'cash' ? parseMoney(cashText) : payableTotal - transferAmount)
      : 0;

  const buildPayment = (): PaymentInfo => ({
    method: paymentMethod,
    cashAmount,
    transferAmount,
    accountName: paymentAccount.trim() || undefined,
    note: paymentNote.trim() || undefined,
  });

  const openPaymentConfirm = (action: 'close' | 'printClose') => {
    setPaymentAction(action);
    setPaymentMethod('unpaid');
    setTransferText('');
    setCashText('');
    setPaymentAccount('');
    setPaymentNote('');
    setLastPaymentInput('transfer');
  };

  const confirmPayment = async () => {
    if (!paymentAction) return;
    const payment = buildPayment();
    try {
      if (paymentAction === 'printClose') {
        await Print.printAsync({ html: getHtml(payment), width: 226 });
      }
      if (roomId) closeRoom(roomId, appliedDiscount, payment);
      setPaymentAction(null);
      navigateHome();
    } catch (e: any) {
      if (e.message !== 'Cancelled') Alert.alert('Lỗi', e.message || String(e));
    }
  };

  // === ACTIONS ===

  // Just print (no close, no confirmation)
  const justPrint = async () => {
    try {
      await Print.printAsync({ html: getHtml(), width: 226 });
    } catch (e: any) {
      if (e.message !== 'Cancelled') Alert.alert('Lỗi', 'Không thể in: ' + (e.message || e));
    }
  };

  // Share PDF
  const sharePDF = async () => {
    try {
      setExporting(true);
      const { uri } = await Print.printToFileAsync({ html: getHtml(), width: 226 });
      await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (e: any) {
      Alert.alert('Lỗi', 'Không thể xuất: ' + (e.message || e));
    } finally {
      setExporting(false);
    }
  };


  const navigateHome = () => {
    setTimeout(() => {
      router.dismissAll();
      router.replace('/(tabs)');
    }, 100);
  };

  const justClose = () => openPaymentConfirm('close');
  const printAndClose = () => openPaymentConfirm('printClose');

  // HTML for WebView preview — same template the user selected
  const previewHtml = renderBillPreviewHtml(getHtml());

  return (
    <View style={s.c}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.hBtn}>
          <Text style={s.hBtnTxt}>← Sửa lại</Text>
        </TouchableOpacity>
        <Text style={s.hTitle}>Hoá đơn</Text>
        <TouchableOpacity onPress={sharePDF} style={s.hActionBtn} activeOpacity={0.6} disabled={exporting}>
          {exporting ? <ActivityIndicator size="small" color={C.primary} /> : <Text style={s.hActionIcon}>📤</Text>}
        </TouchableOpacity>
      </View>

      {/* Template indicator */}
      <View style={s.tmplBar}>
        <Text style={s.tmplTxt}>
          {template.previewEmoji} Mẫu: <Text style={s.tmplName}>{template.name}</Text>
        </Text>
        <Text style={s.hintTxt}>💡 Nhấn món để chỉnh SL</Text>
      </View>

      {/* QR selector bar */}
      {qrCodes.length > 0 && (
        <View style={s.qrBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.qrBarScroll}>
            <TouchableOpacity
              style={[s.qrChip, !billQrId && s.qrChipActive]}
              onPress={() => setBillQrId(null)} activeOpacity={0.6}>
              <Text style={[s.qrChipTxt, !billQrId && s.qrChipTxtActive]}>Không QR</Text>
            </TouchableOpacity>
            {qrCodes.map(qr => {
              const sel = billQrId === qr.id;
              return (
                <TouchableOpacity key={qr.id}
                  style={[s.qrChip, sel && s.qrChipActive]}
                  onPress={() => setBillQrId(sel ? null : qr.id)} activeOpacity={0.6}>
                  <Image source={{ uri: qr.imageUri }} style={s.qrChipImg} resizeMode="contain" />
                  <Text style={[s.qrChipTxt, sel && s.qrChipTxtActive]} numberOfLines={1}>{qr.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Bill preview */}
      <View style={s.previewWrap}>
        <WebView
          key={`bill-${selectedTemplateId}-${focusKey}-${billQrId || 'noqr'}`}
          source={{ html: previewHtml }}
          style={s.webview}
          scrollEnabled={true}
          scalesPageToFit={false}
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Edit items */}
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
        <View style={s.botLeft}>
          <View style={s.discountRow}>
            <Text style={s.discountLabel}>Chiết khấu:</Text>
            <TextInput
              style={s.discountInput}
              value={discountText}
              onChangeText={(t) => {
                setDiscountText(t);
                const n = parseInt(t.replace(/\D/g, ''), 10);
                setDiscount(isNaN(n) ? 0 : n);
              }}
              placeholder="0"
              placeholderTextColor={C.textHint}
              keyboardType="number-pad"
              returnKeyType="done"
            />
          </View>
          <Text style={s.botLabel}>Tổng thanh toán</Text>
          <Text style={s.botTotal}>{formatVND(payableTotal)}</Text>
        </View>
        <View style={s.botBtnCol}>
          <PressButton style={s.printCloseBtn} onPress={printAndClose}>
            <Text style={s.printCloseTxt}>🖨 In bill và đóng</Text>
          </PressButton>
          <View style={s.botBtnRow}>
            <PressButton style={s.closeBtn} onPress={justClose}>
              <Text style={s.closeTxt}>Đóng</Text>
            </PressButton>
            <PressButton style={s.printBtn} onPress={justPrint}>
              <Text style={s.printTxt}>In bill</Text>
            </PressButton>
          </View>
        </View>
      </View>

      <Modal visible={!!paymentAction} transparent animationType="fade" onRequestClose={() => setPaymentAction(null)}>
        <View style={s.payOverlay}>
          <TouchableOpacity style={s.payBackdrop} activeOpacity={1} onPress={() => setPaymentAction(null)} />
          <View style={s.paySheet}>
            <Text style={s.payTitle}>Xác nhận thanh toán</Text>
            <Text style={s.paySub}>Tổng thanh toán</Text>
            <Text style={s.payTotal}>{formatVND(payableTotal)}</Text>

            {([
              ['unpaid', 'Chưa thanh toán'],
              ['cash', 'Đã trả tiền mặt'],
              ['transfer', 'Đã chuyển khoản'],
              ['mixed', 'Chuyển khoản + tiền mặt'],
            ] as [PaymentMethod, string][]).map(([value, label]) => (
              <TouchableOpacity key={value} style={s.payOption} onPress={() => setPaymentMethod(value)} activeOpacity={0.7}>
                <View style={[s.radio, paymentMethod === value && s.radioOn]}>
                  {paymentMethod === value && <View style={s.radioDot} />}
                </View>
                <Text style={s.payOptionTxt}>{label}</Text>
              </TouchableOpacity>
            ))}

            {(paymentMethod === 'transfer' || paymentMethod === 'mixed') && (
              <View style={s.payFields}>
                {paymentMethod === 'mixed' && (
                  <>
                    <View style={s.payFieldRow}>
                      <Text style={s.payLabel}>Chuyển khoản</Text>
                      <TextInput
                        style={s.payInput}
                        value={transferText}
                        onChangeText={(v) => { setLastPaymentInput('transfer'); setTransferText(v.replace(/\D/g, '')); }}
                        placeholder="0"
                        placeholderTextColor={C.textHint}
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={s.payFieldRow}>
                      <Text style={s.payLabel}>Tiền mặt</Text>
                      <TextInput
                        style={s.payInput}
                        value={cashText}
                        onChangeText={(v) => { setLastPaymentInput('cash'); setCashText(v.replace(/\D/g, '')); }}
                        placeholder="Tự tính"
                        placeholderTextColor={C.textHint}
                        keyboardType="number-pad"
                      />
                    </View>
                    <Text style={s.payComputed}>
                      CK: {formatVND(transferAmount)} · Tiền mặt: {formatVND(cashAmount)}
                    </Text>
                  </>
                )}

                <Text style={s.payLabel}>TK nhận</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.accountChips}>
                  {qrCodes.map(qr => (
                    <TouchableOpacity key={qr.id} style={[s.accountChip, paymentAccount === qr.name && s.accountChipOn]} onPress={() => setPaymentAccount(qr.name)}>
                      <Text style={[s.accountChipTxt, paymentAccount === qr.name && s.accountChipTxtOn]} numberOfLines={1}>{qr.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TextInput
                  style={s.payInputFull}
                  value={paymentAccount}
                  onChangeText={setPaymentAccount}
                  placeholder="VD: Trần Trường Giang"
                  placeholderTextColor={C.textHint}
                />
              </View>
            )}

            <Text style={s.payLabel}>Ghi chú</Text>
            <TextInput
              style={s.payInputFull}
              value={paymentNote}
              onChangeText={setPaymentNote}
              placeholder="VD: khách còn nợ, đã gửi bill qua Telegram..."
              placeholderTextColor={C.textHint}
            />

            <PressButton style={s.paySaveBtn} onPress={confirmPayment}>
              <Text style={s.paySaveTxt}>{paymentAction === 'printClose' ? 'In và lưu' : 'Lưu'}</Text>
            </PressButton>
          </View>
        </View>
      </Modal>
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
    width: BILL_PREVIEW_WIDTH,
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
    paddingHorizontal: S.lg, paddingVertical: S.md,
    borderTopWidth: 1, borderTopColor: C.divider,
  },
  botLabel: { ...F.xs, color: C.textSec, marginTop: 2 },
  botTotal: { ...F.xl, fontWeight: '800', color: C.red },
  botLeft: { flex: 1, marginRight: S.md },
  discountRow: { flexDirection: 'row', alignItems: 'center', gap: S.xs, marginBottom: 2 },
  discountLabel: { ...F.xs, color: C.textSec },
  discountInput: {
    ...F.xs, color: C.red, fontWeight: '600',
    borderBottomWidth: 1, borderBottomColor: C.divider,
    paddingVertical: 0, paddingHorizontal: S.xs,
    minWidth: 60, textAlign: 'right',
  },
  botBtnCol: { gap: S.xs },
  botBtnRow: { flexDirection: 'row', gap: S.xs },
  printCloseBtn: {
    backgroundColor: '#f59e0b', paddingHorizontal: S.md, paddingVertical: S.sm,
    borderRadius: R.sm, alignItems: 'center',
  },
  printCloseTxt: { ...F.xs, fontWeight: '700', color: C.white },
  closeBtn: {
    borderWidth: 1.5, borderColor: C.red, backgroundColor: C.white,
    paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm,
  },
  closeTxt: { ...F.xs, fontWeight: '700', color: C.red },
  printBtn: {
    backgroundColor: C.green, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm,
  },
  printTxt: { ...F.xs, fontWeight: '700', color: C.textWhite },

  // Payment confirmation
  payOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: S.lg },
  payBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  paySheet: { width: '100%', maxWidth: 360, backgroundColor: C.white, borderRadius: R.lg, padding: S.lg },
  payTitle: { ...F.md, color: C.text, fontWeight: '900', textAlign: 'center' },
  paySub: { ...F.xs, color: C.textSec, fontWeight: '700', textAlign: 'center', marginTop: S.xs },
  payTotal: { ...F.xxl, color: C.red, fontWeight: '900', textAlign: 'center', marginBottom: S.md },
  payOption: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: S.sm },
  payOptionTxt: { ...F.sm, color: C.text, fontWeight: '700' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.textSec, justifyContent: 'center', alignItems: 'center' },
  radioOn: { borderColor: C.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary },
  payFields: { marginTop: S.xs },
  payFieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md, marginTop: S.sm },
  payLabel: { ...F.xs, color: C.textSec, fontWeight: '900', marginTop: S.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  payInput: { minWidth: 130, flex: 1, borderBottomWidth: 1, borderBottomColor: C.text, paddingVertical: S.xs, ...F.sm, color: C.text, fontWeight: '800', textAlign: 'right' },
  payInputFull: { borderWidth: 1, borderColor: C.border, backgroundColor: C.bgSoft, borderRadius: R.sm, paddingHorizontal: S.md, paddingVertical: S.sm, ...F.sm, color: C.text, fontWeight: '700', marginTop: S.xs },
  payComputed: { ...F.xs, color: C.primary, fontWeight: '800', marginTop: S.sm, textAlign: 'right' },
  accountChips: { gap: S.xs, paddingVertical: S.xs },
  accountChip: { maxWidth: 140, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgSoft, borderRadius: 999, paddingHorizontal: S.md, paddingVertical: S.xs },
  accountChipOn: { borderColor: C.primary, backgroundColor: C.primaryLight },
  accountChipTxt: { ...F.xs, color: C.textSec, fontWeight: '800' },
  accountChipTxtOn: { color: C.primary },
  paySaveBtn: { marginTop: S.lg, minHeight: 52, backgroundColor: C.green, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center' },
  paySaveTxt: { ...F.sm, color: C.white, fontWeight: '900' },

  // QR selector bar
  qrBar: {
    backgroundColor: C.white,
    borderBottomWidth: 1, borderBottomColor: C.divider,
    paddingVertical: S.xs,
  },
  qrBarScroll: { paddingHorizontal: S.md, gap: S.sm },
  qrChip: {
    flexDirection: 'row', alignItems: 'center', gap: S.xs,
    backgroundColor: C.bg, borderRadius: 20, borderWidth: 1.5, borderColor: C.divider,
    paddingHorizontal: S.md, paddingVertical: S.xs,
  },
  qrChipActive: { borderColor: C.green, backgroundColor: C.greenBg },
  qrChipImg: { width: 24, height: 24, borderRadius: 4 },
  qrChipTxt: { ...F.xs, fontWeight: '600', color: C.textSec, maxWidth: 80 },
  qrChipTxtActive: { color: C.green },
});
