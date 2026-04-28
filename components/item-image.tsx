import React from 'react';
import { Image, Text, View, StyleSheet } from 'react-native';
import { ITEM_IMAGES } from '@/data/items';

interface ItemImageProps {
  itemId: string;
  imageUri?: string;
  emoji: string;
  size?: number;
}

/**
 * Hiển thị ảnh sản phẩm:
 * 1. Nếu có imageUri (user tự chọn) → hiển thị ảnh từ URI
 * 2. Nếu item ID có trong ITEM_IMAGES (bundled) → hiển thị ảnh bundled
 * 3. Fallback → hiển thị emoji
 */
export function ItemImage({ itemId, imageUri, emoji, size = 40 }: ItemImageProps) {
  const bundledImage = ITEM_IMAGES[itemId];

  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={[styles.img, { width: size, height: size, borderRadius: size * 0.2 }]}
        resizeMode="cover"
      />
    );
  }

  if (bundledImage) {
    return (
      <Image
        source={bundledImage}
        style={[styles.img, { width: size, height: size, borderRadius: size * 0.2 }]}
        resizeMode="cover"
      />
    );
  }

  // Fallback emoji
  return (
    <View style={[styles.emojiFallback, { width: size, height: size, borderRadius: size * 0.2 }]}>
      <Text style={{ fontSize: size * 0.55 }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img: {
    backgroundColor: '#f0f0f0',
  },
  emojiFallback: {
    backgroundColor: '#f4f6f8',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
