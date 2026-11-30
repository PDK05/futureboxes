import { useCallback } from 'react';
import { Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { MAX_PHOTOS } from '@/domain/validation';
import type { DraftPhoto } from './create-session';

export type PickPhotosResult =
  | { status: 'canceled' }
  | { status: 'full' }
  /** Quyền bị từ chối: hiện khối cảnh báo + nút "Mở Cài đặt". */
  | { status: 'denied'; canAskAgain: boolean }
  | {
      status: 'picked';
      photos: DraftPhoto[];
      /** Số ảnh không đọc được/không hợp lệ (E6): báo "Không thêm được một số ảnh". */
      failed: number;
      /** Số ảnh bị bỏ vì vượt số còn lại (E3): báo "Tối đa 3 ảnh". */
      overLimit: number;
    }
  | { status: 'error' };

let seq = 0;
const nextId = () => `draft-photo-${Date.now()}-${seq++}`;

/**
 * Chọn ảnh từ thư viện (F4 AC 4.2). Chỉ giữ đường dẫn tạm; nén và chép vào thư mục hộp là việc của F5.
 * Quyền: chỉ hỏi khi chưa cấp và còn hỏi được; thư viện hệ thống (Android photo picker, iOS PHPicker)
 * thường không cần quyền, nên chỉ coi là "từ chối" khi hệ điều hành báo từ chối rõ ràng.
 */
export async function pickPhotos(currentCount: number): Promise<PickPhotosResult> {
  const remaining = MAX_PHOTOS - currentCount;
  if (remaining <= 0) return { status: 'full' };
  try {
    let permission = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    }
    if (!permission.granted) return { status: 'denied', canAskAgain: permission.canAskAgain };

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: 1,
    });
    if (result.canceled) return { status: 'canceled' };

    const valid = result.assets.filter(
      (a) => typeof a.uri === 'string' && a.uri.length > 0 && (a.type === undefined || a.type === 'image' || a.type === null),
    );
    const failed = result.assets.length - valid.length;
    const accepted = valid.slice(0, remaining);
    return {
      status: 'picked',
      photos: accepted.map((a) => ({ id: nextId(), uri: a.uri, width: a.width, height: a.height })),
      failed,
      overLimit: valid.length - accepted.length,
    };
  } catch {
    return { status: 'error' };
  }
}

/** Mở màn hình cài đặt của hệ điều hành (nút "Mở Cài đặt"). */
export function openSystemSettings(): void {
  Linking.openSettings().catch(() => {});
}

/** Hook gói hàm để màn hình dễ thay bằng bản giả trong test. */
export function usePhotoPicker() {
  return { pick: useCallback((count: number) => pickPhotos(count), []), openSettings: openSystemSettings };
}
