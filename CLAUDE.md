# CLAUDE.md — Karaoke Manager

> File hướng dẫn cho AI (và developer) khi làm việc với codebase này.

## Tổng quan dự án

**Karaoke Manager** là ứng dụng quản lý phòng karaoke (POS) viết bằng **React Native + Expo SDK 54** với **Expo Router v6** (file-based routing). App hỗ trợ Android/iOS/Web, phong cách thiết kế **KiotViet-inspired** — nền trắng sạch, primary xanh dương, typography rõ ràng.

### Chức năng chính
- **Quản lý phòng**: 8 phòng (6 thường + 2 VIP), mở phòng → tự bày đồ → đối soát → xuất bill → đóng phòng
- **Đối soát hàng**: Giao diện segmented counter + numpad sheet để chỉnh số lượng còn lại từng item
- **Xuất hóa đơn**: 3 mẫu bill HTML (Classic/Modern/Minimal), preview qua WebView, xuất PDF / in trực tiếp
- **Lịch sử bill**: Lưu tự động khi đóng phòng, xem chi tiết, chia sẻ dạng text
- **Cài đặt**: Thông tin quán, chọn mẫu bill (preview trước), quản lý danh sách đồ (thêm/xóa, chọn ảnh)

---

## Tech Stack

| Layer            | Công nghệ                                                    |
|------------------|---------------------------------------------------------------|
| Framework        | Expo SDK 54 (`expo@~54.0.33`)                                |
| Routing          | Expo Router v6 (file-based, typed routes)                     |
| Language         | TypeScript (strict mode)                                      |
| UI               | React Native core (`View`, `Text`, `StyleSheet`, `ScrollView`) |
| Navigation       | `@react-navigation/bottom-tabs` v7 + Stack (expo-router)     |
| State            | React Context + `useState` + `useCallback` (không dùng Redux) |
| Bill render      | HTML template → `react-native-webview` preview                |
| Print/Export     | `expo-print` (PDF) + `expo-sharing`                           |
| Image Picker     | `expo-image-picker`                                           |
| Animations       | `react-native-reanimated` v4 + `Animated` API gốc            |
| Path alias       | `@/*` → `./*` (tsconfig paths)                                |

---

## Cấu trúc thư mục

```
NewApp/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root Stack layout (StoreProvider wrapper)
│   ├── bill.tsx                  # Màn hình xem/xuất bill (modal)
│   ├── checkout/
│   │   └── [roomId].tsx          # Đối soát phòng (dynamic route)
│   └── (tabs)/
│       ├── _layout.tsx           # Bottom tab navigator (Phòng/Lịch sử/Cài đặt)
│       ├── index.tsx             # Tab "Phòng" — grid phòng, mở phòng
│       ├── history.tsx           # Tab "Lịch sử" — danh sách bill cũ
│       └── settings.tsx          # Tab "Cài đặt" — thông tin quán, mẫu bill, đồ
├── components/
│   └── item-image.tsx            # Component hiển thị ảnh sản phẩm (bundled/URI/emoji)
├── constants/
│   └── theme.ts                  # Design tokens: Colors (C), Spacing (S), Fonts (F), Radii (R), shadow()
├── data/
│   ├── store.ts                  # Context/Provider — state toàn app (rooms, billHistory, customItems...)
│   ├── items.ts                  # Danh sách đồ mặc định, ITEM_IMAGES map, formatVND()
│   └── bill-templates.ts         # 3 mẫu bill HTML (Classic/Modern/Minimal) + StoreInfo
├── assets/images/                # Ảnh sản phẩm (.webp) + icon/splash
├── app.json                      # Expo config (bundle ID: com.karaoke.manager)
├── tsconfig.json                 # TypeScript config (strict, path alias @/*)
└── package.json                  # Dependencies & scripts
```

---

## Design System (constants/theme.ts)

### Colors (`C`)
```
primary: #1a73e8 (xanh dương Google)     primaryLight: #e8f0fe     primaryDark: #1557b0
bg: #f4f6f8 (nền xám nhạt)              card/white: #ffffff
text: #1a1a2e        textSec: #5f6368    textHint: #9aa0a6         textWhite: #ffffff
green: #0d904f       greenBg: #e6f4ea    (trạng thái "trống")
orange: #e37400      orangeBg: #fef7e0   (trạng thái "đang dùng")
red: #d93025         redBg: #fce8e6      (xóa, tổng tiền)
border: #dadce0      divider: #e8eaed
```

### Spacing (`S`)
`xs:4  sm:8  md:12  lg:16  xl:24  xxl:32`

### Font sizes (`F`)
`xs:11  sm:13  md:15  lg:17  xl:22  xxl:28` — mỗi size có lineHeight tương ứng.

### Border Radius (`R`)
`sm:8  md:12  lg:16`

### Shadow
`shadow(elevation)` — cross-platform (iOS shadowOffset, Android elevation, Web boxShadow).

---

## State Management (data/store.ts)

Sử dụng **React Context** duy nhất `StoreProvider` wrap toàn app:

### State
| Field               | Type                | Mô tả                              |
|---------------------|---------------------|-------------------------------------|
| `rooms`             | `Room[]`            | 8 phòng, status available/occupied  |
| `billHistory`       | `BillHistoryEntry[]`| Bill đã đóng, newest first          |
| `selectedTemplateId`| `string`            | ID mẫu bill đang chọn              |
| `storeInfo`         | `StoreInfo`         | Tên quán, địa chỉ, SĐT            |
| `customItems`       | `ItemType[]`        | Danh sách đồ (default + user thêm) |

### Actions
| Action            | Mô tả                                                    |
|-------------------|-----------------------------------------------------------|
| `openRoom(id)`    | Set status→occupied, gán startTime, bày items từ customItems |
| `closeRoom(id)`   | Lưu bill vào history, reset phòng→available               |
| `updateRemaining` | Cập nhật số lượng còn lại 1 item trong phòng              |
| `generateBill`    | Tính bill từ items đã dùng (consumed > 0)                 |
| `resetRoom`       | Reset tất cả item về defaultQty                           |
| `clearHistory`    | Xóa toàn bộ lịch sử bill                                 |
| `addItem`/`removeItem` | Thêm/xóa item custom                                |

> ⚠️ **Lưu ý**: State hiện tại là **in-memory only** — mất khi reload app. Chưa có persistence (AsyncStorage/SQLite).

---

## Luồng chính (User Flow)

```
[Tab Phòng] ──tap phòng trống──→ Alert "Mở phòng?" ──→ openRoom()
                                                           ↓
[Tab Phòng] ──tap phòng đang dùng──→ /checkout/[roomId]
                                          ↓
                              Đối soát: chỉnh remaining mỗi item
                              (Counter bar / NumSheet / Quick actions)
                                          ↓
                              "Xuất bill →" ──→ /bill (modal)
                                          ↓
                              Preview WebView (HTML template)
                              Chỉnh SL inline (edit chips)
                              "📄 PDF" / "🖨️ In" / "Hoàn tất ✓"
                                          ↓
                              closeRoom() → lưu history → về Tab Phòng
```

---

## Quy tắc khi code

### Style
- **KHÔNG dùng Tailwind** — chỉ `StyleSheet.create()` với tokens từ `theme.ts`
- Import colors/spacing: `import { C, S, F, R, shadow } from '@/constants/theme'`
- Font weight dùng string: `'600'`, `'700'`, `'800'`

### Components
- Tất cả component dùng **function component** + hooks
- Emoji làm icon (không dùng icon library) — VD: 🎤 🏠 📋 ⚙️ 👑
- Ảnh sản phẩm qua `<ItemImage>` component (xử lý bundled/URI/emoji fallback)

### Routing
- File-based routing (Expo Router): tên file = route
- Dynamic route: `[roomId].tsx` → `useLocalSearchParams<{ roomId: string }>()`
- Navigate: `router.push()`, `router.back()`, `router.dismissAll()`
- Data truyền qua params (VD: `billData: JSON.stringify(bill)`)

### State
- Dùng `useStore()` hook để truy cập context
- Mutations qua các action functions (`openRoom`, `closeRoom`, `updateRemaining`...)
- Không dùng Redux/Zustand

### Bill Templates
- Mỗi template là 1 hàm `renderHtml(data, store) → string` trả về full HTML document
- Fixed width 80mm (chuẩn bill nhiệt)
- Template registry trong `BILL_TEMPLATES` array

### Tiền tệ
- Format: `formatVND(amount)` → `"15.000đ"` (locale vi-VN)
- Giá tính bằng VND, integer (không có decimal)

---

## Scripts

```bash
npm start          # expo start (dev server)
npm run android    # expo start --android
npm run ios        # expo start --ios  
npm run web        # expo start --web
npm run lint       # expo lint
```

> **Lưu ý**: Không có script `dev`. Dùng `npm start` hoặc `npx expo start`.

---

## Những điều cần cải thiện (TODO)

- [ ] **Persistence**: Thêm AsyncStorage/SQLite để lưu rooms, history, settings qua reload
- [ ] **Search/Filter**: Tìm kiếm bill theo ngày/phòng trong tab Lịch sử
- [ ] **Thêm/sửa phòng**: Hiện tại phòng hardcode 8 phòng, chưa CRUD
- [ ] **Giá theo thời gian**: Tính tiền phòng theo giờ (chưa có)
- [ ] **Auth**: Chưa có đăng nhập/phân quyền
- [ ] **Backend**: Chưa có API/server — hoàn toàn local
