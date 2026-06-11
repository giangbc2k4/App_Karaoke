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
