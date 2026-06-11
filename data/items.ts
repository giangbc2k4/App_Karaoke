// Danh mục đồ uống & đồ ăn mặc định trong phòng karaoke

export interface ItemType {
  id: string;
  name: string;
  price: number; // VND
  unit: string; // 'chai', 'lon', 'gói', 'ly', 'két'...
  defaultQty: number; // Số lượng bày mặc định
  category: 'hourly' | 'beer' | 'softdrink' | 'snack' | 'fruit' | 'other' | 'extra';
  emoji: string;        // fallback khi không có ảnh
  imageUri?: string;    // URI ảnh do user chọn (cho custom items)
}

// ============ STATIC IMAGE MAP ============
// Map item ID → require() source cho các item mặc định
// require() phải là static path, không dùng biến được

export const ITEM_IMAGES: Record<string, any> = {
  'bia-tiger': require('@/assets/images/BiaTiger.webp'),
  'bia-saigon': require('@/assets/images/biaSaiGon.webp'),
  'bia-heineken': require('@/assets/images/Heineken.webp'),
  'coca': require('@/assets/images/Coca.webp'),
  'pepsi': require('@/assets/images/pepsi.webp'),
  'nuoc-suoi': require('@/assets/images/Nuocloc.webp'),
  'redbull': require('@/assets/images/redbull.webp'),
  'hat-huong-duong': require('@/assets/images/huongduong.webp'),
  'khau-dau-phong': require('@/assets/images/lacrang.webp'),
  'khan-lanh': require('@/assets/images/khanlanh.webp'),
  'dia-trai-cay': require('@/assets/images/traicay.webp'),
};

export const DEFAULT_ITEMS: ItemType[] = [
  // Dịch vụ theo giờ (auto-tính từ thời gian mở phòng)
  { id: 'gio-hat', name: 'Giờ hát', price: 100000, unit: 'giờ', defaultQty: 0, category: 'hourly', emoji: '🎤' },

  // Bia
  { id: 'bia-tiger', name: 'Bia Tiger', price: 18000, unit: 'lon', defaultQty: 12, category: 'beer', emoji: '🍺' },
  { id: 'bia-saigon', name: 'Bia Sài Gòn', price: 15000, unit: 'lon', defaultQty: 12, category: 'beer', emoji: '🍺' },
  { id: 'bia-heineken', name: 'Heineken', price: 22000, unit: 'lon', defaultQty: 6, category: 'beer', emoji: '🍻' },

  // Nước ngọt
  { id: 'coca', name: 'Coca Cola', price: 12000, unit: 'lon', defaultQty: 6, category: 'softdrink', emoji: '🥤' },
  { id: 'pepsi', name: 'Pepsi', price: 12000, unit: 'lon', defaultQty: 6, category: 'softdrink', emoji: '🥤' },
  { id: 'sevenup', name: '7 Up', price: 12000, unit: 'lon', defaultQty: 6, category: 'softdrink', emoji: '🥤' },
  { id: 'redbull', name: 'Red Bull', price: 15000, unit: 'lon', defaultQty: 4, category: 'softdrink', emoji: '⚡' },
  { id: 'nuoc-suoi', name: 'Nước suối', price: 8000, unit: 'chai', defaultQty: 10, category: 'softdrink', emoji: '💧' },

  // Đồ ăn vặt
  { id: 'bimbim-lay', name: "Snack Lay's", price: 15000, unit: 'gói', defaultQty: 5, category: 'snack', emoji: '🥨' },
  { id: 'bimbim-ostar', name: 'Snack Ostar', price: 12000, unit: 'gói', defaultQty: 5, category: 'snack', emoji: '🍿' },
  { id: 'hat-huong-duong', name: 'Hạt hướng dương', price: 15000, unit: 'gói', defaultQty: 3, category: 'snack', emoji: '🌻' },
  { id: 'khau-dau-phong', name: 'Đậu phộng', price: 12000, unit: 'gói', defaultQty: 3, category: 'snack', emoji: '🥜' },

  // Trái cây
  { id: 'dia-trai-cay', name: 'Đĩa trái cây', price: 89000, unit: 'đĩa', defaultQty: 1, category: 'fruit', emoji: '🍉' },

  // Khác
  { id: 'khan-lanh', name: 'Khăn lạnh', price: 5000, unit: 'cái', defaultQty: 10, category: 'other', emoji: '🧊' },
];

export const CATEGORY_LABELS: Record<string, string> = {
  hourly: '⏰ Dịch vụ theo giờ',
  beer: '🍺 Bia',
  softdrink: '🥤 Nước ngọt',
  snack: '🍿 Đồ ăn vặt',
  fruit: '🍉 Trái cây',
  other: '📦 Khác',
  extra: '🛒 Phát sinh',
};

export const CATEGORY_ORDER = ['hourly', 'beer', 'softdrink', 'snack', 'fruit', 'other', 'extra'];

export function formatVND(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ';
}
