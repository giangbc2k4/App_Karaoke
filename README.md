# App_Karaoke

Mobile app for managing karaoke room orders, checkout, and bill history. The app is built with Expo Router and React Native, with local product/order data and assets for drinks and snacks.

## Features

- Room order screen with menu items and product images.
- Checkout flow by room ID.
- Bill screen and order history.
- Settings tab for app configuration.
- Local data modules for items, store information, and bill templates.
- APK build helper scripts.

## Tech Stack

- Expo 54
- React Native 0.81
- React 19
- TypeScript
- Expo Router
- AsyncStorage
- Expo Image Picker, Print, Sharing, File System

## Project Structure

```text
app/                 App routes and tab screens
components/          Reusable UI components
constants/           Theme constants
data/                Store, item, and bill template data
assets/images/       Product and app images
build-apk.js         APK build helper
```

## Getting Started

```bash
npm install
npm start
```

Run on a target platform:

```bash
npm run android
npm run ios
npm run web
```

## Build APK

```bash
node build-apk.js
```

## Notes

- Product data is currently stored locally in the repository.
- Add screenshots of the order, checkout, bill, and history screens before using this as a portfolio project.

## Luồng sử dụng chi tiết

1. Nhân viên mở tab phòng và chọn phòng cần phục vụ.
2. Mặt hàng trong `data/items.ts` được thêm vào đơn với số lượng tương ứng.
3. Màn hình checkout theo `roomId` tổng hợp món, số lượng và thành tiền.
4. Sau khi xác nhận, hóa đơn được lưu cục bộ và xuất hiện trong lịch sử.
5. Màn hình bill có thể dùng các module Print/Sharing/File System để in hoặc chia sẻ chứng từ.

## Dữ liệu và tùy chỉnh cửa hàng

- `data/items.ts`: danh mục bia, nước ngọt, đồ ăn và giá bán.
- `data/store.ts`: thông tin cửa hàng hiển thị trên hóa đơn.
- `data/bill-templates.ts`: nội dung/mẫu trình bày hóa đơn.
- `assets/images/`: ảnh sản phẩm và nhận diện ứng dụng.

Khi thay đổi sản phẩm, giữ ID ổn định để hóa đơn cũ vẫn đọc đúng. Giá nên lưu dưới dạng số nguyên VND, không dùng số thực. Dữ liệu hiện ở local nên cần sao lưu trước khi xóa app hoặc đổi thiết bị.

## Build và phát hành

Repository có `eas.json`, `build-apk.js` và `build-apk.bat`. Trước khi build, đăng nhập Expo/EAS, kiểm tra package identifier trong `app.json`, icon/splash và version. Có thể chạy `node build-apk.js` theo helper hiện có hoặc dùng trực tiếp `eas build --platform android`.

## Giới hạn và an toàn dữ liệu

- Chưa có backend hay đồng bộ nhiều thiết bị.
- AsyncStorage phù hợp dữ liệu nhỏ, không phải cơ sở dữ liệu giao dịch.
- Cần chống bấm thanh toán hai lần và xác nhận trước khi xóa hóa đơn.
- Cần kiểm thử in/chia sẻ trên thiết bị thật; web có thể không hỗ trợ đầy đủ API native.
- Nếu dùng thực tế, nên thêm đăng nhập nhân viên, phân quyền, ca làm và backup.
