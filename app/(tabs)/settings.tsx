import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { CATEGORY_LABELS, CATEGORY_ORDER, formatVND, ItemType } from '@/data/items';
import { BILL_TEMPLATES, BillTemplate } from '@/data/bill-templates';
import { useStore, BillData } from '@/data/store';
import { ItemImage } from '@/components/item-image';
import { C, S, F, R, shadow } from '@/constants/theme';

// Sample bill data for template preview
const SAMPLE_BILL: BillData = {
  roomName: 'Phòng VIP 1',
  startTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  endTime: new Date().toISOString(),
  items: [
    { name: 'Bia Tiger', emoji: '🍺', unit: 'lon', initial: 12, remaining: 5, consumed: 7, price: 18000, total: 126000 },
    { name: 'Coca Cola', emoji: '🥤', unit: 'lon', initial: 6, remaining: 3, consumed: 3, price: 12000, total: 36000 },
    { name: "Snack Lay's", emoji: '🥨', unit: 'gói', initial: 5, remaining: 3, consumed: 2, price: 15000, total: 30000 },
    { name: 'Khăn lạnh', emoji: '🧊', unit: 'cái', initial: 10, remaining: 4, consumed: 6, price: 5000, total: 30000 },
  ],
  grandTotal: 222000,
};

const CATEGORY_OPTIONS: { value: ItemType['category']; label: string }[] = [
  { value: 'beer', label: '🍺 Bia' },
  { value: 'softdrink', label: '🥤 Nước ngọt' },
  { value: 'snack', label: '🍿 Đồ ăn' },
  { value: 'fruit', label: '🍉 Trái cây' },
  { value: 'other', label: '📦 Khác' },
];

export default function SettingsScreen() {
  const { selectedTemplateId, setSelectedTemplate, storeInfo, setStoreInfo, customItems, addItem, removeItem } = useStore();
  const insets = useSafeAreaInsets();

  // Store info editing
  const [editingStore, setEditingStore] = useState(false);
  const [tempName, setTempName] = useState(storeInfo.name);
  const [tempAddress, setTempAddress] = useState(storeInfo.address);
  const [tempPhone, setTempPhone] = useState(storeInfo.phone);

  // Template preview
  const [previewTemplate, setPreviewTemplate] = useState<BillTemplate | null>(null);

  // Add item form
  const [showAddItem, setShowAddItem] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newCategory, setNewCategory] = useState<ItemType['category']>('other');
  const [newEmoji, setNewEmoji] = useState('📦');
  const [newImageUri, setNewImageUri] = useState<string | undefined>(undefined);

  const grouped = CATEGORY_ORDER.map(cat => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    items: customItems.filter(i => i.category === cat),
  })).filter(g => g.items.length > 0);

  // ─── Store Info ───
  const saveStoreInfo = () => {
    setStoreInfo({ name: tempName.trim() || 'KARAOKE', address: tempAddress.trim(), phone: tempPhone.trim() });
    setEditingStore(false);
  };
  const cancelEdit = () => {
    setTempName(storeInfo.name); setTempAddress(storeInfo.address); setTempPhone(storeInfo.phone);
    setEditingStore(false);
  };

  // ─── Image Picker ───
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Cần quyền truy cập thư viện ảnh để chọn ảnh sản phẩm.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setNewImageUri(result.assets[0].uri);
    }
  };

  // ─── Add Item ───
  const resetAddForm = () => {
    setNewName(''); setNewPrice(''); setNewUnit(''); setNewQty('');
    setNewCategory('other'); setNewEmoji('📦'); setNewImageUri(undefined);
  };
  const handleAddItem = () => {
    const name = newName.trim();
    const price = parseInt(newPrice) || 0;
    const unit = newUnit.trim() || 'cái';
    const qty = parseInt(newQty) || 1;
    if (!name) { Alert.alert('Lỗi', 'Nhập tên sản phẩm'); return; }
    if (price <= 0) { Alert.alert('Lỗi', 'Nhập giá hợp lệ'); return; }

    const id = `custom-${Date.now()}`;
    addItem({ id, name, price, unit, defaultQty: qty, category: newCategory, emoji: newEmoji, imageUri: newImageUri });
    resetAddForm();
    setShowAddItem(false);
  };
  const handleRemoveItem = (item: ItemType) => {
    Alert.alert('Xoá', `Xoá "${item.name}" khỏi danh sách?`, [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: () => removeItem(item.id) },
    ]);
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
        <Text style={s.title}>Cài đặt</Text>
        <Text style={s.sub}>Thông tin quán, mẫu bill & danh sách đồ</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* ─── STORE INFO ─── */}
        <Text style={s.sectionTitle}>🏪 Thông tin quán</Text>
        <View style={[s.card, shadow(1)]}>
          {editingStore ? (
            <View style={s.editForm}>
              <Text style={s.inputLabel}>Tên quán</Text>
              <TextInput style={s.input} value={tempName} onChangeText={setTempName}
                placeholder="VD: KARAOKE STAR" placeholderTextColor={C.textHint} />
              <Text style={s.inputLabel}>Địa chỉ</Text>
              <TextInput style={s.input} value={tempAddress} onChangeText={setTempAddress}
                placeholder="VD: 123 Nguyễn Huệ, Q1" placeholderTextColor={C.textHint} />
              <Text style={s.inputLabel}>Số điện thoại</Text>
              <TextInput style={s.input} value={tempPhone} onChangeText={setTempPhone}
                placeholder="VD: 0901234567" placeholderTextColor={C.textHint} keyboardType="phone-pad" />
              <View style={s.editActions}>
                <TouchableOpacity style={s.cancelBtn} onPress={cancelEdit}>
                  <Text style={s.cancelBtnTxt}>Huỷ</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.saveBtn} onPress={saveStoreInfo}>
                  <Text style={s.saveBtnTxt}>💾 Lưu</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={s.storePreview} onPress={() => setEditingStore(true)} activeOpacity={0.6}>
              <View style={s.storePreviewLeft}>
                <Text style={s.storeIcon}>🎤</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.storeName}>{storeInfo.name}</Text>
                  {storeInfo.address ? <Text style={s.storeDetail}>📍 {storeInfo.address}</Text> : null}
                  {storeInfo.phone ? <Text style={s.storeDetail}>📞 {storeInfo.phone}</Text> : null}
                  {!storeInfo.address && !storeInfo.phone && (
                    <Text style={s.storeHint}>Nhấn để thêm địa chỉ & SĐT</Text>
                  )}
                </View>
              </View>
              <Text style={{ fontSize: 18 }}>✏️</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ─── TEMPLATE PICKER ─── */}
        <Text style={s.sectionTitle}>🧾 Mẫu hóa đơn</Text>
        {BILL_TEMPLATES.map(tmpl => {
          const active = tmpl.id === selectedTemplateId;
          return (
            <View key={tmpl.id} style={[s.tmplCard, shadow(1), active && s.tmplCardActive]}>
              <TouchableOpacity style={s.tmplMain} onPress={() => setSelectedTemplate(tmpl.id)} activeOpacity={0.6}>
                <Text style={s.tmplEmoji}>{tmpl.previewEmoji}</Text>
                <View style={s.tmplInfo}>
                  <Text style={[s.tmplName, active && s.tmplNameActive]}>{tmpl.name}</Text>
                  <Text style={s.tmplDesc}>{tmpl.description}</Text>
                </View>
                {active && <View style={s.tmplCheck}><Text style={s.tmplCheckTxt}>✓</Text></View>}
              </TouchableOpacity>
              <TouchableOpacity style={s.previewBtn} onPress={() => setPreviewTemplate(tmpl)} activeOpacity={0.6}>
                <Text style={s.previewBtnTxt}>👁 Xem trước</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ─── ITEMS LIST ─── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>📦 Danh sách đồ mặc định</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => setShowAddItem(true)} activeOpacity={0.6}>
            <Text style={s.addBtnTxt}>＋ Thêm</Text>
          </TouchableOpacity>
        </View>
        {grouped.map(g => (
          <View key={g.category} style={[s.card, shadow(1)]}>
            <Text style={s.catTitle}>{g.label}</Text>
            {g.items.map((item, i) => (
              <View key={item.id} style={[s.row, i < g.items.length - 1 && s.rowBorder]}>
                <ItemImage itemId={item.id} imageUri={item.imageUri} emoji={item.emoji} size={40} />
                <View style={s.info}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={s.price}>{formatVND(item.price)} / {item.unit}</Text>
                </View>
                <View style={s.qtyBadge}>
                  <Text style={s.qty}>{item.defaultQty}</Text>
                </View>
                {item.id.startsWith('custom-') && (
                  <TouchableOpacity style={s.delBtn} onPress={() => handleRemoveItem(item)} activeOpacity={0.6}>
                    <Text style={s.delBtnTxt}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        ))}
        <View style={{ height: S.xxl * 2 }} />
      </ScrollView>

      {/* ═══ TEMPLATE PREVIEW MODAL ═══ */}
      <Modal visible={!!previewTemplate} animationType="slide" transparent={false} onRequestClose={() => setPreviewTemplate(null)}>
        <View style={[s.modalContainer, { paddingTop: Math.max(insets.top, 12) }]}>
          <View style={s.modalHeader}>
            <TouchableOpacity onPress={() => setPreviewTemplate(null)} style={s.modalCloseBtn}>
              <Text style={s.modalCloseTxt}>← Đóng</Text>
            </TouchableOpacity>
            <Text style={s.modalTitle}>{previewTemplate?.previewEmoji} {previewTemplate?.name}</Text>
            <TouchableOpacity onPress={() => { if (previewTemplate) setSelectedTemplate(previewTemplate.id); setPreviewTemplate(null); }} style={s.modalUseBtn}>
              <Text style={s.modalUseTxt}>Chọn mẫu này</Text>
            </TouchableOpacity>
          </View>
          <View style={s.previewLabel}>
            <Text style={s.previewLabelTxt}>📋 Xem trước dữ liệu mẫu — Bill 80mm</Text>
          </View>
          {previewTemplate && (
            <View style={s.webviewWrap}>
              <WebView
                source={{ html: previewTemplate.renderHtml(SAMPLE_BILL, storeInfo) }}
                style={s.webview}
                scrollEnabled={true}
                scalesPageToFit={false}
                showsVerticalScrollIndicator={false}
              />
            </View>
          )}
        </View>
      </Modal>

      {/* ═══ ADD ITEM MODAL ═══ */}
      <Modal visible={showAddItem} animationType="slide" transparent={true} onRequestClose={() => { setShowAddItem(false); resetAddForm(); }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.addOverlay}>
          <TouchableOpacity style={s.addBg} onPress={() => { setShowAddItem(false); resetAddForm(); }} activeOpacity={1} />
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }} keyboardShouldPersistTaps="handled">
            <View style={[s.addSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
              <View style={s.addHandle} />
              <Text style={s.addTitle}>Thêm sản phẩm mới</Text>

              {/* Image picker */}
              <Text style={s.inputLabel}>Ảnh sản phẩm</Text>
              <TouchableOpacity style={s.imgPicker} onPress={pickImage} activeOpacity={0.6}>
                {newImageUri ? (
                  <Image source={{ uri: newImageUri }} style={s.imgPreview} resizeMode="cover" />
                ) : (
                  <View style={s.imgPlaceholder}>
                    <Text style={s.imgPlaceholderIcon}>📷</Text>
                    <Text style={s.imgPlaceholderTxt}>Chọn ảnh</Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Name */}
              <Text style={s.inputLabel}>Tên sản phẩm *</Text>
              <TextInput style={s.input} value={newName} onChangeText={setNewName}
                placeholder="VD: Bia 333" placeholderTextColor={C.textHint} />

              {/* Price + Unit row */}
              <View style={s.formRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>Giá (VNĐ) *</Text>
                  <TextInput style={s.input} value={newPrice} onChangeText={setNewPrice}
                    placeholder="15000" placeholderTextColor={C.textHint} keyboardType="numeric" />
                </View>
                <View style={{ width: S.sm }} />
                <View style={{ flex: 0.5 }}>
                  <Text style={s.inputLabel}>Đơn vị</Text>
                  <TextInput style={s.input} value={newUnit} onChangeText={setNewUnit}
                    placeholder="lon" placeholderTextColor={C.textHint} />
                </View>
                <View style={{ width: S.sm }} />
                <View style={{ flex: 0.4 }}>
                  <Text style={s.inputLabel}>SL</Text>
                  <TextInput style={s.input} value={newQty} onChangeText={setNewQty}
                    placeholder="6" placeholderTextColor={C.textHint} keyboardType="numeric" />
                </View>
              </View>

              {/* Category */}
              <Text style={s.inputLabel}>Danh mục</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: S.xs }}>
                <View style={s.catPicker}>
                  {CATEGORY_OPTIONS.map(c => (
                    <TouchableOpacity key={c.value}
                      style={[s.catOpt, newCategory === c.value && s.catOptActive]}
                      onPress={() => setNewCategory(c.value)} activeOpacity={0.6}>
                      <Text style={[s.catOptTxt, newCategory === c.value && s.catOptTxtActive]}>{c.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              {/* Actions */}
              <View style={s.addActions}>
                <TouchableOpacity style={s.cancelBtn} onPress={() => { setShowAddItem(false); resetAddForm(); }}>
                  <Text style={s.cancelBtnTxt}>Huỷ</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.saveBtn} onPress={handleAddItem}>
                  <Text style={s.saveBtnTxt}>＋ Thêm sản phẩm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.white, paddingBottom: S.lg, paddingHorizontal: S.xl, borderBottomWidth: 1, borderBottomColor: C.divider },
  title: { ...F.xl, fontWeight: '700', color: C.text },
  sub: { ...F.sm, color: C.textSec, marginTop: S.xs },
  content: { padding: S.md },

  sectionTitle: { ...F.sm, fontWeight: '700', color: C.text, marginTop: S.lg, marginBottom: S.sm, marginLeft: S.xs },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: S.lg, marginBottom: S.sm, marginHorizontal: S.xs },

  // Store info
  storePreview: { flexDirection: 'row', alignItems: 'center', padding: S.lg },
  storePreviewLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  storeIcon: { fontSize: 32, marginRight: S.md },
  storeName: { ...F.md, fontWeight: '700', color: C.text },
  storeDetail: { ...F.sm, color: C.textSec, marginTop: 2 },
  storeHint: { ...F.xs, color: C.textHint, marginTop: 2, fontStyle: 'italic' },

  editForm: { padding: S.lg },
  inputLabel: { ...F.xs, fontWeight: '600', color: C.textSec, marginTop: S.md, marginBottom: S.xs },
  input: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.divider, borderRadius: R.sm, padding: S.md, ...F.md, color: C.text },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: S.sm, marginTop: S.lg },
  cancelBtn: { paddingHorizontal: S.lg, paddingVertical: S.md, borderRadius: R.sm, borderWidth: 1, borderColor: C.divider },
  cancelBtnTxt: { ...F.sm, color: C.textSec, fontWeight: '600' },
  saveBtn: { paddingHorizontal: S.xl, paddingVertical: S.md, borderRadius: R.sm, backgroundColor: C.primary },
  saveBtnTxt: { ...F.sm, color: C.textWhite, fontWeight: '700' },

  // Template
  tmplCard: { backgroundColor: C.white, borderRadius: R.md, marginBottom: S.sm, borderWidth: 2, borderColor: C.divider, overflow: 'hidden' },
  tmplCardActive: { borderColor: C.primary, backgroundColor: C.primaryLight },
  tmplMain: { flexDirection: 'row', alignItems: 'center', padding: S.lg },
  tmplEmoji: { fontSize: 28, marginRight: S.md },
  tmplInfo: { flex: 1 },
  tmplName: { ...F.md, fontWeight: '700', color: C.text },
  tmplNameActive: { color: C.primary },
  tmplDesc: { ...F.xs, color: C.textSec, marginTop: 2 },
  tmplCheck: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  tmplCheckTxt: { color: C.textWhite, fontWeight: '800', fontSize: 14 },
  previewBtn: { borderTopWidth: 1, borderTopColor: C.divider, paddingVertical: S.sm, alignItems: 'center', backgroundColor: '#fafbfc' },
  previewBtnTxt: { ...F.sm, color: C.primary, fontWeight: '600' },

  // Preview modal
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.white, paddingHorizontal: S.lg, paddingVertical: S.md,
    borderBottomWidth: 1, borderBottomColor: C.divider,
  },
  modalCloseBtn: { paddingVertical: S.sm },
  modalCloseTxt: { ...F.sm, fontWeight: '600', color: C.primary },
  modalTitle: { ...F.md, fontWeight: '700', color: C.text },
  modalUseBtn: { backgroundColor: C.primary, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm },
  modalUseTxt: { ...F.xs, fontWeight: '700', color: C.textWhite },
  previewLabel: { backgroundColor: C.primaryLight, paddingVertical: S.sm, paddingHorizontal: S.lg },
  previewLabelTxt: { ...F.xs, color: C.primary, textAlign: 'center' },
  webviewWrap: { flex: 1, alignItems: 'center', backgroundColor: '#e0e0e0', padding: S.lg },
  webview: { width: 302, flex: 1, backgroundColor: C.white, borderRadius: 4 },

  // Add item
  addBtn: { backgroundColor: C.primary, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm },
  addBtnTxt: { ...F.sm, fontWeight: '700', color: C.textWhite },
  delBtn: { marginLeft: S.sm, padding: S.xs },
  delBtnTxt: { fontSize: 16, color: C.red, fontWeight: '700' },

  addOverlay: { flex: 1 },
  addBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  addSheet: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: S.xl, paddingTop: S.lg },
  addHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.divider, alignSelf: 'center', marginBottom: S.md },
  addTitle: { ...F.lg, fontWeight: '700', color: C.text, textAlign: 'center', marginBottom: S.xs },
  formRow: { flexDirection: 'row' },

  // Image picker
  imgPicker: { marginTop: S.xs, alignSelf: 'flex-start' },
  imgPreview: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#f0f0f0' },
  imgPlaceholder: {
    width: 72, height: 72, borderRadius: 12, backgroundColor: C.bg,
    borderWidth: 1.5, borderColor: C.divider, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center',
  },
  imgPlaceholderIcon: { fontSize: 24 },
  imgPlaceholderTxt: { ...F.xs, color: C.textHint, marginTop: 2 },

  catPicker: { flexDirection: 'row', gap: S.xs },
  catOpt: { paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: 20, backgroundColor: C.bg, borderWidth: 1, borderColor: C.divider },
  catOptActive: { backgroundColor: C.primaryLight, borderColor: C.primary },
  catOptTxt: { ...F.xs, color: C.textSec, fontWeight: '600' },
  catOptTxtActive: { color: C.primary },

  addActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: S.sm, marginTop: S.lg },

  // Items
  card: { backgroundColor: C.white, borderRadius: R.md, marginBottom: S.md, borderWidth: 1, borderColor: C.divider, overflow: 'hidden' },
  catTitle: { ...F.sm, fontWeight: '700', color: C.primary, textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: S.lg, paddingVertical: S.md, backgroundColor: C.primaryLight },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md, gap: S.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.divider },
  info: { flex: 1 },
  name: { ...F.md, fontWeight: '500', color: C.text },
  price: { ...F.sm, color: C.textSec, marginTop: 2 },
  qtyBadge: { backgroundColor: C.primaryLight, paddingHorizontal: S.md, paddingVertical: S.xs, borderRadius: 8 },
  qty: { ...F.md, fontWeight: '700', color: C.primary },
});
