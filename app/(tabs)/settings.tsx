import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { PressButton } from '@/components/press-button';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { CATEGORY_LABELS, CATEGORY_ORDER, formatVND, ItemType } from '@/data/items';
import { BILL_PREVIEW_WIDTH, BILL_TEMPLATES, BillTemplate, renderBillPreviewHtml } from '@/data/bill-templates';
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
  { value: 'hourly', label: '⏰ Dịch vụ giờ' },
  { value: 'beer', label: '🍺 Bia' },
  { value: 'softdrink', label: '🥤 Nước ngọt' },
  { value: 'snack', label: '🍿 Đồ ăn' },
  { value: 'fruit', label: '🍉 Trái cây' },
  { value: 'other', label: '📦 Khác' },
];

export default function SettingsScreen() {
  const { selectedTemplateId, setSelectedTemplate, storeInfo, setStoreInfo, customItems, addItem, removeItem, updateItem, rooms, addRoom, removeRoom, updateRoomName, priceTiers, setPriceTiers, qrCodes, selectedQrId, addQrCode, removeQrCode, setSelectedQr } = useStore();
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

  // Room management
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingRoomName, setEditingRoomName] = useState('');
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');

  // Edit item
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemPrice, setEditItemPrice] = useState('');
  const [editItemQty, setEditItemQty] = useState('');

  // Price tier editing
  const [editTierId, setEditTierId] = useState<string | null>(null);
  const [editTierName, setEditTierName] = useState('');
  const [editTierPrice, setEditTierPrice] = useState('');

  // QR code management
  const [showAddQr, setShowAddQr] = useState(false);
  const [newQrName, setNewQrName] = useState('');
  const [newQrImageUri, setNewQrImageUri] = useState<string | undefined>(undefined);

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

  const pickQrImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Cần quyền truy cập thư viện ảnh.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      try {
        // Convert to base64 data URI so WebView and expo-print can render it
        const base64 = await FileSystem.readAsStringAsync(result.assets[0].uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const mimeType = result.assets[0].uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
        setNewQrImageUri(`data:${mimeType};base64,${base64}`);
      } catch {
        // Fallback to file URI if base64 fails
        setNewQrImageUri(result.assets[0].uri);
      }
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

        {/* ─── ROOM MANAGEMENT ─── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>🚪 Quản lý phòng</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => { setNewRoomName(''); setShowAddRoom(true); }} activeOpacity={0.6}>
            <Text style={s.addBtnTxt}>＋ Thêm phòng</Text>
          </TouchableOpacity>
        </View>
        <View style={[s.card, shadow(1)]}>
          {rooms.map((room, i) => {
            const isEditing = editingRoomId === room.id;
            const isOccupied = room.status === 'occupied';
            return (
              <View key={room.id} style={[s.roomRow, i < rooms.length - 1 && s.rowBorder]}>
                <View style={[s.roomIcon, { backgroundColor: isOccupied ? C.orangeBg : C.greenBg }]}>
                  <Text style={{ fontSize: 16 }}>{room.name.includes('VIP') ? '👑' : '🎤'}</Text>
                </View>
                {isEditing ? (
                  <View style={s.roomEditRow}>
                    <TextInput
                      style={s.roomEditInput}
                      value={editingRoomName}
                      onChangeText={setEditingRoomName}
                      autoFocus
                      selectTextOnFocus
                      placeholderTextColor={C.textHint}
                    />
                    <TouchableOpacity style={s.roomSaveBtn} onPress={() => {
                      if (editingRoomName.trim()) updateRoomName(room.id, editingRoomName.trim());
                      setEditingRoomId(null);
                    }}>
                      <Text style={s.roomSaveTxt}>✓</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.roomCancelBtn} onPress={() => setEditingRoomId(null)}>
                      <Text style={s.roomCancelTxt}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <View style={s.roomInfo}>
                      <Text style={s.roomName}>{room.name}</Text>
                      {isOccupied && <Text style={s.roomOccupied}>Đang dùng</Text>}
                    </View>
                    <TouchableOpacity style={s.roomEditBtn} onPress={() => {
                      setEditingRoomId(room.id);
                      setEditingRoomName(room.name);
                    }} activeOpacity={0.6}>
                      <Text style={{ fontSize: 14 }}>✏️</Text>
                    </TouchableOpacity>
                    {!isOccupied && (
                      <TouchableOpacity style={s.roomDelBtn} onPress={() => {
                        Alert.alert('Xoá phòng', `Xoá "${room.name}"?`, [
                          { text: 'Huỷ', style: 'cancel' },
                          { text: 'Xoá', style: 'destructive', onPress: () => removeRoom(room.id) },
                        ]);
                      }} activeOpacity={0.6}>
                        <Text style={s.delBtnTxt}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            );
          })}
          {rooms.length === 0 && (
            <View style={{ padding: S.xl, alignItems: 'center' }}>
              <Text style={{ ...F.sm, color: C.textSec }}>Chưa có phòng nào. Nhấn ＋ Thêm phòng để tạo.</Text>
            </View>
          )}
        </View>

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
                <PressButton style={s.cancelBtn} onPress={cancelEdit}>
                  <Text style={s.cancelBtnTxt}>Huỷ</Text>
                </PressButton>
                <PressButton style={s.saveBtn} onPress={saveStoreInfo}>
                  <Text style={s.saveBtnTxt}>💾 Lưu</Text>
                </PressButton>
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
              <PressButton style={s.tmplMain} onPress={() => setSelectedTemplate(tmpl.id)}>
                <Text style={s.tmplEmoji}>{tmpl.previewEmoji}</Text>
                <View style={s.tmplInfo}>
                  <Text style={[s.tmplName, active && s.tmplNameActive]}>{tmpl.name}</Text>
                  <Text style={s.tmplDesc}>{tmpl.description}</Text>
                </View>
                {active && <View style={s.tmplCheck}><Text style={s.tmplCheckTxt}>✓</Text></View>}
              </PressButton>
              <PressButton style={s.previewBtn} onPress={() => setPreviewTemplate(tmpl)}>
                <Text style={s.previewBtnTxt}>👁 Xem trước</Text>
              </PressButton>
            </View>
          );
        })}

        {/* ─── ITEMS LIST ─── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>📦 Danh sách đồ mặc định</Text>
          <PressButton style={s.addBtn} onPress={() => setShowAddItem(true)}>
            <Text style={s.addBtnTxt}>＋ Thêm</Text>
          </PressButton>
        </View>
        {grouped.map(g => (
          <View key={g.category} style={[s.card, shadow(1)]}>
            <Text style={s.catTitle}>{g.label}</Text>
            {g.items.map((item, i) => (
              <TouchableOpacity key={item.id} style={[s.row, i < g.items.length - 1 && s.rowBorder]}
                activeOpacity={0.6} onPress={() => {
                  setEditItemId(item.id);
                  setEditItemName(item.name);
                  setEditItemPrice(item.price.toString());
                  setEditItemQty(item.defaultQty.toString());
                }}>
                <ItemImage itemId={item.id} imageUri={item.imageUri} emoji={item.emoji} size={40} />
                <View style={s.info}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={s.price}>{formatVND(item.price)} / {item.unit}</Text>
                </View>
                <View style={s.qtyBadge}>
                  <Text style={s.qty}>{item.defaultQty}</Text>
                </View>
                <Text style={{ fontSize: 14, marginLeft: 4 }}>✏️</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* ── PRICE TIERS ── */}
        <Text style={s.sectionTitle}>💰 Mức giá dịch vụ tiếp viên</Text>
        <View style={[s.card, shadow(1)]}>
          {priceTiers.map((tier, i) => (
            <TouchableOpacity key={tier.id} style={[s.row, i < priceTiers.length - 1 && s.rowBorder]}
              activeOpacity={0.6} onPress={() => {
                setEditTierId(tier.id);
                setEditTierName(tier.name);
                setEditTierPrice(tier.price.toString());
              }}>
              <View style={[s.qtyBadge, { backgroundColor: '#fce4ec' }]}>
                <Text style={[s.qty, { color: '#e91e63' }]}>👑</Text>
              </View>
              <View style={s.info}>
                <Text style={s.name}>{tier.name}</Text>
                <Text style={s.price}>{formatVND(tier.price)} / giờ</Text>
              </View>
              <Text style={{ fontSize: 14 }}>✏️</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={s.addTierBtn} onPress={() => {
            const id = `tier-${Date.now()}`;
            setPriceTiers([...priceTiers, { id, name: `VIP ${priceTiers.length + 1}`, price: 200000 }]);
          }} activeOpacity={0.6}>
            <Text style={s.addTierTxt}>＋ Thêm mức giá</Text>
          </TouchableOpacity>
        </View>

        {/* ── QR CODES ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>📱 Mã QR thanh toán</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => {
            setNewQrName('');
            setNewQrImageUri(undefined);
            setShowAddQr(true);
          }} activeOpacity={0.6}>
            <Text style={s.addBtnTxt}>＋ Thêm QR</Text>
          </TouchableOpacity>
        </View>
        <View style={[s.card, shadow(1)]}>
          {qrCodes.length === 0 && (
            <View style={{ padding: S.xl, alignItems: 'center' }}>
              <Text style={{ ...F.sm, color: C.textSec }}>Chưa có mã QR. Nhấn ＋ Thêm QR để import ảnh.</Text>
            </View>
          )}
          {qrCodes.map((qr, i) => {
            const isActive = selectedQrId === qr.id;
            return (
              <View key={qr.id} style={[s.qrRow, i < qrCodes.length - 1 && s.rowBorder]}>
                <TouchableOpacity style={s.qrRadio} onPress={() => setSelectedQr(isActive ? null : qr.id)} activeOpacity={0.6}>
                  <View style={[s.qrRadioCircle, isActive && s.qrRadioActive]}>
                    {isActive && <View style={s.qrRadioDot} />}
                  </View>
                </TouchableOpacity>
                <Image source={{ uri: qr.imageUri }} style={s.qrThumb} resizeMode="contain" />
                <View style={s.info}>
                  <Text style={s.name}>{qr.name}</Text>
                  {isActive && <Text style={s.qrActiveTxt}>✓ Đang dùng</Text>}
                </View>
                <TouchableOpacity onPress={() => {
                  Alert.alert('Xoá QR', `Xoá "${qr.name}"?`, [
                    { text: 'Huỷ', style: 'cancel' },
                    { text: 'Xoá', style: 'destructive', onPress: () => removeQrCode(qr.id) },
                  ]);
                }} activeOpacity={0.6}>
                  <Text style={s.delBtnTxt}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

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
                source={{ html: renderBillPreviewHtml(previewTemplate.renderHtml(SAMPLE_BILL, storeInfo)) }}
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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[s.addOverlay, s.centerOverlay]}>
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
                <PressButton style={s.cancelBtn} onPress={() => { setShowAddItem(false); resetAddForm(); }}>
                  <Text style={s.cancelBtnTxt}>Huỷ</Text>
                </PressButton>
                <PressButton style={s.saveBtn} onPress={handleAddItem}>
                  <Text style={s.saveBtnTxt}>＋ Thêm sản phẩm</Text>
                </PressButton>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
      {/* ═══ ADD ROOM MODAL ═══ */}
      <Modal visible={showAddRoom} animationType="fade" transparent={true} onRequestClose={() => setShowAddRoom(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[s.addOverlay, s.centerOverlay]}>
          <TouchableOpacity style={s.addBg} onPress={() => setShowAddRoom(false)} activeOpacity={1} />
          <View style={[s.addRoomSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={s.addHandle} />
            <Text style={s.addTitle}>Thêm phòng mới</Text>
            <Text style={s.inputLabel}>Tên phòng *</Text>
            <TextInput
              style={s.input}
              value={newRoomName}
              onChangeText={setNewRoomName}
              placeholder="VD: Phòng 9, Phòng VIP 3..."
              placeholderTextColor={C.textHint}
              autoFocus
            />
            <View style={s.addActions}>
              <PressButton style={s.cancelBtn} onPress={() => setShowAddRoom(false)}>
                <Text style={s.cancelBtnTxt}>Huỷ</Text>
              </PressButton>
              <PressButton style={s.saveBtn} onPress={() => {
                if (!newRoomName.trim()) { Alert.alert('Lỗi', 'Nhập tên phòng'); return; }
                addRoom(newRoomName.trim());
                setShowAddRoom(false);
                setNewRoomName('');
              }}>
                <Text style={s.saveBtnTxt}>＋ Thêm phòng</Text>
              </PressButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══ EDIT ITEM MODAL ═══ */}
      <Modal visible={!!editItemId} animationType="fade" transparent onRequestClose={() => setEditItemId(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[s.addOverlay, s.centerOverlay]}>
          <TouchableOpacity style={s.addBg} onPress={() => setEditItemId(null)} activeOpacity={1} />
          <View style={[s.editSheet, s.centerSheet]}>
            <Text style={s.addTitle}>✏️ Chỉnh sản phẩm</Text>
            <Text style={s.inputLabel}>Tên</Text>
            <TextInput style={s.input} value={editItemName} onChangeText={setEditItemName} placeholderTextColor={C.textHint} />
            <View style={s.formRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.inputLabel}>Đơn giá (VNĐ)</Text>
                <TextInput style={s.input} value={editItemPrice}
                  onChangeText={v => setEditItemPrice(v.replace(/[^0-9]/g,''))}
                  keyboardType="number-pad" placeholderTextColor={C.textHint} />
              </View>
              <View style={{ width: S.sm }} />
              <View style={{ flex: 0.5 }}>
                <Text style={s.inputLabel}>SL mặc định</Text>
                <TextInput style={s.input} value={editItemQty}
                  onChangeText={v => setEditItemQty(v.replace(/[^0-9]/g,''))}
                  keyboardType="number-pad" placeholderTextColor={C.textHint} />
              </View>
            </View>
            <View style={s.addActions}>
              <PressButton style={s.delItemBtn} onPress={() => {
                const item = customItems.find(i => i.id === editItemId);
                if (item) handleRemoveItem(item);
                setEditItemId(null);
              }}>
                <Text style={s.delItemTxt}>🗑 Xóa</Text>
              </PressButton>
              <PressButton style={s.saveBtn} onPress={() => {
                const price = parseInt(editItemPrice) || 0;
                const qty = parseInt(editItemQty) || 0;
                if (editItemId && price > 0) {
                  updateItem(editItemId, { name: editItemName.trim(), price, defaultQty: qty });
                }
                setEditItemId(null);
              }}>
                <Text style={s.saveBtnTxt}>💾 Lưu</Text>
              </PressButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══ EDIT TIER MODAL ═══ */}
      <Modal visible={!!editTierId} animationType="fade" transparent onRequestClose={() => setEditTierId(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.addOverlay}>
          <TouchableOpacity style={s.addBg} onPress={() => setEditTierId(null)} activeOpacity={1} />
          <View style={[s.editSheet, s.centerSheet]}>
            <Text style={s.addTitle}>👑 Chỉnh mức giá</Text>
            <Text style={s.inputLabel}>Tên mức giá</Text>
            <TextInput style={s.input} value={editTierName} onChangeText={setEditTierName} placeholderTextColor={C.textHint} />
            <Text style={s.inputLabel}>Giá / giờ (VNĐ)</Text>
            <TextInput style={s.input} value={editTierPrice}
              onChangeText={v => setEditTierPrice(v.replace(/[^0-9]/g,''))}
              keyboardType="number-pad" placeholderTextColor={C.textHint} />
            <View style={s.addActions}>
              <PressButton style={s.delItemBtn} onPress={() => {
                if (priceTiers.length <= 1) { Alert.alert('Lỗi', 'Phải giữ ít nhất 1 mức giá'); return; }
                setPriceTiers(priceTiers.filter(t => t.id !== editTierId));
                setEditTierId(null);
              }}>
                <Text style={s.delItemTxt}>🗑 Xóa</Text>
              </PressButton>
              <PressButton style={s.saveBtn} onPress={() => {
                const price = parseInt(editTierPrice) || 0;
                if (editTierId && price > 0) {
                  setPriceTiers(priceTiers.map(t => t.id === editTierId ? { ...t, name: editTierName.trim(), price } : t));
                }
                setEditTierId(null);
              }}>
                <Text style={s.saveBtnTxt}>💾 Lưu</Text>
              </PressButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══ ADD QR MODAL ═══ */}
      <Modal visible={showAddQr} animationType="fade" transparent onRequestClose={() => setShowAddQr(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.addOverlay}>
          <TouchableOpacity style={s.addBg} onPress={() => setShowAddQr(false)} activeOpacity={1} />
          <View style={[s.addRoomSheet, { paddingBottom: Math.max(insets.bottom, 16), maxHeight: '82%' }]}>
            <View style={s.addHandle} />
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={s.addTitle}>📱 Thêm mã QR</Text>
              <Text style={s.inputLabel}>Ảnh QR Code *</Text>
              <TouchableOpacity style={s.qrImgPicker} onPress={pickQrImage} activeOpacity={0.6}>
                {newQrImageUri ? (
                  <Image source={{ uri: newQrImageUri }} style={s.qrImgPreview} resizeMode="contain" />
                ) : (
                  <View style={s.qrImgPlaceholder}>
                    <Text style={{ fontSize: 28 }}>📷</Text>
                    <Text style={s.imgPlaceholderTxt}>Chọn ảnh QR</Text>
                  </View>
                )}
              </TouchableOpacity>
              <Text style={s.inputLabel}>Tên (VD: chị Hải, Anh Nam...)</Text>
              <TextInput
                style={s.input}
                value={newQrName}
                onChangeText={setNewQrName}
                placeholder="Nhập tên chủ tài khoản"
                placeholderTextColor={C.textHint}
              />
              <View style={s.addActions}>
                <PressButton style={s.cancelBtn} onPress={() => setShowAddQr(false)}>
                  <Text style={s.cancelBtnTxt}>Huỷ</Text>
                </PressButton>
                <PressButton style={s.saveBtn} onPress={() => {
                  if (!newQrImageUri) { Alert.alert('Lỗi', 'Chọn ảnh QR code'); return; }
                  const name = newQrName.trim() || 'QR ' + (qrCodes.length + 1);
                  addQrCode(name, newQrImageUri);
                  setShowAddQr(false);
                }}>
                  <Text style={s.saveBtnTxt}>＋ Thêm QR</Text>
                </PressButton>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.bg, paddingBottom: S.lg, paddingHorizontal: S.lg },
  title: { ...F.xl, fontWeight: '900', color: C.text },
  sub: { ...F.sm, color: C.textSec, marginTop: S.xs, fontWeight: '600' },
  content: { paddingHorizontal: S.lg, paddingBottom: S.xxl },

  sectionTitle: { ...F.sm, fontWeight: '900', color: C.text, marginTop: S.xl, marginBottom: S.sm, marginLeft: S.xs },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: S.xl, marginBottom: S.sm, marginHorizontal: S.xs },

  // Store info
  storePreview: { flexDirection: 'row', alignItems: 'center', padding: S.lg },
  storePreviewLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  storeIcon: { fontSize: 28, marginRight: S.md },
  storeName: { ...F.md, fontWeight: '900', color: C.text },
  storeDetail: { ...F.sm, color: C.textSec, marginTop: 2, fontWeight: '600' },
  storeHint: { ...F.xs, color: C.textHint, marginTop: 2, fontStyle: 'italic' },

  editForm: { padding: S.lg },
  inputLabel: { ...F.xs, fontWeight: '900', color: C.textSec, marginTop: S.md, marginBottom: S.xs, textTransform: 'uppercase', letterSpacing: 0.6 },
  input: { backgroundColor: C.bgSoft, borderWidth: 1, borderColor: C.border, borderRadius: R.sm, padding: S.md, ...F.md, color: C.text },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: S.sm, marginTop: S.lg },
  cancelBtn: { flex: 1, paddingHorizontal: S.lg, paddingVertical: S.md, borderRadius: R.sm, borderWidth: 1, borderColor: C.divider, alignItems: 'center', backgroundColor: C.white },
  cancelBtnTxt: { ...F.sm, color: C.textSec, fontWeight: '900' },
  saveBtn: { flex: 1, paddingHorizontal: S.lg, paddingVertical: S.md, borderRadius: R.sm, backgroundColor: C.primary, alignItems: 'center' },
  saveBtnTxt: { ...F.sm, color: C.textWhite, fontWeight: '900' },

  // Template
  tmplCard: { backgroundColor: C.white, borderRadius: R.lg, marginBottom: S.md, borderWidth: 1, borderColor: C.divider, overflow: 'hidden' },
  tmplCardActive: { borderColor: C.primary, backgroundColor: C.white },
  tmplMain: { flexDirection: 'row', alignItems: 'center', padding: S.lg },
  tmplEmoji: { fontSize: 28, marginRight: S.md },
  tmplInfo: { flex: 1 },
  tmplName: { ...F.md, fontWeight: '900', color: C.text },
  tmplNameActive: { color: C.primary },
  tmplDesc: { ...F.xs, color: C.textSec, marginTop: 2 },
  tmplCheck: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  tmplCheckTxt: { color: C.textWhite, fontWeight: '800', fontSize: 14 },
  previewBtn: { borderTopWidth: 1, borderTopColor: C.divider, paddingVertical: S.md, alignItems: 'center', backgroundColor: C.bgSoft },
  previewBtnTxt: { ...F.sm, color: C.primary, fontWeight: '900' },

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
  webviewWrap: { flex: 1, alignItems: 'center', backgroundColor: C.bg, padding: S.lg },
  webview: { width: BILL_PREVIEW_WIDTH, flex: 1, backgroundColor: C.white, borderRadius: 4 },

  // Add item
  addBtn: { backgroundColor: C.primary, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: R.sm, minHeight: 36, justifyContent: 'center' },
  addBtnTxt: { ...F.xs, fontWeight: '900', color: C.textWhite },
  delBtn: { marginLeft: S.sm, padding: S.xs },
  delBtnTxt: { fontSize: 16, color: C.red, fontWeight: '700' },

  addOverlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'stretch' },
  addBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  addSheet: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: S.lg, paddingTop: S.lg, width: '100%' },
  addHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.divider, alignSelf: 'center', marginBottom: S.md },
  addTitle: { ...F.lg, fontWeight: '900', color: C.text, textAlign: 'center', marginBottom: S.xs },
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

  addActions: { flexDirection: 'row', gap: S.sm, marginTop: S.lg },

  // Items
  card: { backgroundColor: C.white, borderRadius: R.lg, marginBottom: S.md, borderWidth: 1, borderColor: C.divider, overflow: 'hidden' },
  catTitle: { ...F.xs, fontWeight: '900', color: C.primary, textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: S.lg, paddingVertical: S.md, backgroundColor: C.primaryLight },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md, gap: S.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.divider },
  info: { flex: 1 },
  name: { ...F.md, fontWeight: '800', color: C.text },
  price: { ...F.sm, color: C.textSec, marginTop: 2, fontWeight: '600' },
  qtyBadge: { backgroundColor: C.primaryLight, paddingHorizontal: S.md, paddingVertical: S.xs, borderRadius: 8 },
  qty: { ...F.md, fontWeight: '700', color: C.primary },

  // Room management
  roomRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md, gap: S.sm },
  roomIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  roomInfo: { flex: 1 },
  roomName: { ...F.md, fontWeight: '900', color: C.text },
  roomOccupied: { ...F.xs, color: C.orange, fontWeight: '500', marginTop: 1 },
  roomEditBtn: { padding: S.sm },
  roomDelBtn: { padding: S.sm },
  roomEditRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.xs },
  roomEditInput: { flex: 1, backgroundColor: C.bg, borderWidth: 1, borderColor: C.primary, borderRadius: R.sm, padding: S.sm, ...F.md, color: C.text },
  roomSaveBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.green, justifyContent: 'center', alignItems: 'center' },
  roomSaveTxt: { color: C.textWhite, fontWeight: '800', fontSize: 14 },
  roomCancelBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: C.divider },
  roomCancelTxt: { color: C.textSec, fontWeight: '700', fontSize: 14 },
  addRoomSheet: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: S.lg, paddingTop: S.lg, width: '100%' },

  // Edit modals
  editSheet: { backgroundColor: C.white, borderRadius: R.lg, padding: S.lg, width: '92%', maxWidth: 390 },
  centerOverlay: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: S.lg },
  centerSheet: { alignSelf: 'center' },
  delItemBtn: { flex: 1, backgroundColor: C.redBg, borderRadius: R.sm, paddingVertical: S.md, alignItems: 'center' },
  delItemTxt: { ...F.sm, fontWeight: '900', color: C.red },
  addTierBtn: { alignItems: 'center', padding: S.md, borderTopWidth: 1, borderTopColor: C.divider },
  addTierTxt: { ...F.sm, fontWeight: '700', color: C.primary },

  // QR code management
  qrRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md, gap: S.md },
  qrRadio: { padding: S.xs },
  qrRadioCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.divider, justifyContent: 'center', alignItems: 'center' },
  qrRadioActive: { borderColor: C.green },
  qrRadioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.green },
  qrThumb: { width: 50, height: 50, borderRadius: R.sm, backgroundColor: '#f5f5f5' },
  qrActiveTxt: { ...F.xs, color: C.green, fontWeight: '600', marginTop: 1 },
  qrImgPicker: { marginTop: S.xs, alignSelf: 'center' },
  qrImgPreview: { width: 140, height: 140, borderRadius: R.md, backgroundColor: '#f5f5f5' },
  qrImgPlaceholder: {
    width: 140, height: 140, borderRadius: R.md, backgroundColor: C.bg,
    borderWidth: 1.5, borderColor: C.divider, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center',
  },
});
