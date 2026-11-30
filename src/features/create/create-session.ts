import { useSyncExternalStore } from 'react';

import type { CapsuleType, EpochMs } from '@/domain/capsule';
import type { UnlockPreset } from '@/domain/unlock-presets';

/**
 * Phiên tạo hộp (F4): dữ liệu đang soạn, CHỈ nằm trong bộ nhớ (AC 4.9: không lưu bản nháp xuống đĩa).
 * Giữ qua lại giữa biểu mẫu, tấm chọn thời điểm và Xem trước. Mất khi ứng dụng bị tắt.
 */

export interface DraftPhoto {
  /** Mã cục bộ ổn định cho danh sách (không phải mã trong cơ sở dữ liệu). */
  id: string;
  /** Đường dẫn TẠM do bộ chọn ảnh trả về; chép vào thư mục hộp là việc của F5. */
  uri: string;
  width: number;
  height: number;
}

export interface CreateDraft {
  type: CapsuleType | null;
  content: string;
  photos: readonly DraftPhoto[];
  /** Giữ cả khi loại là Kỷ niệm (E10); khi tạo hộp Kỷ niệm phải bỏ qua. */
  reflectionQuestion: string;
  unlockAt: EpochMs | null;
  /** Lựa chọn nhanh đã dùng (để đánh dấu lại khi mở tấm), null nếu tùy chỉnh hoặc chưa chọn. */
  unlockPreset: UnlockPreset | null;
  /** Mã ảnh mà tệp gốc không còn tồn tại (đường dẫn tạm bị dọn); biểu mẫu đánh dấu lỗi và báo bỏ ảnh đó. */
  missingPhotoIds: readonly string[];
  /** Thời điểm mở đã thành quá khứ khi ở Xem trước (E9); biểu mẫu hiện lỗi tại trường thời điểm mở. */
  unlockExpired: boolean;
  /** Lỗi khi khóa (F5) để Xem trước hiện biểu ngữ: không lưu được ảnh hoặc không ghi được hộp. */
  lockError: LockError | null;
}

export type LockError = 'photo' | 'save';

export const EMPTY_DRAFT: CreateDraft = {
  type: null,
  content: '',
  photos: [],
  reflectionQuestion: '',
  unlockAt: null,
  unlockPreset: null,
  missingPhotoIds: [],
  unlockExpired: false,
  lockError: null,
};

/**
 * "Đã có dữ liệu" (create-capsule.md mục 3): văn bản không rỗng, hoặc 1 ảnh, hoặc câu hỏi không rỗng,
 * hoặc đã chọn thời điểm mở. Loại hộp không tính. Văn bản chỉ có khoảng trắng coi như rỗng.
 */
export function isDraftDirty(draft: CreateDraft): boolean {
  // Kỷ niệm không có câu hỏi: câu hỏi giữ tạm (E10) là phần ẩn, không tính là dữ liệu người dùng đang thấy.
  const questionVisible = draft.type !== 'memory';
  return (
    draft.content.trim().length > 0 ||
    draft.photos.length > 0 ||
    (questionVisible && draft.reflectionQuestion.trim().length > 0) ||
    draft.unlockAt !== null
  );
}

let state: CreateDraft = EMPTY_DRAFT;
const listeners = new Set<() => void>();

function set(next: CreateDraft) {
  state = next;
  listeners.forEach((l) => l());
}

export const createSession = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setType(type: CapsuleType) {
    if (state.type !== type) set({ ...state, type });
  },
  setContent(content: string) {
    set({ ...state, content });
  },
  setReflectionQuestion(reflectionQuestion: string) {
    set({ ...state, reflectionQuestion });
  },
  addPhotos(photos: readonly DraftPhoto[]) {
    set({ ...state, photos: [...state.photos, ...photos] });
  },
  removePhoto(id: string) {
    set({
      ...state,
      photos: state.photos.filter((p) => p.id !== id),
      missingPhotoIds: state.missingPhotoIds.filter((m) => m !== id),
    });
  },
  setUnlock(unlockAt: EpochMs | null, unlockPreset: UnlockPreset | null = null) {
    set({ ...state, unlockAt, unlockPreset, unlockExpired: false });
  },
  /** Đánh dấu các ảnh không còn tồn tại (kể cả khi F5 báo lỗi ảnh gốc mất). */
  flagMissingPhotos(ids: readonly string[]) {
    set({ ...state, missingPhotoIds: ids });
  },
  /** Đánh dấu thời điểm mở đã thành quá khứ (E9). */
  flagUnlockExpired() {
    if (!state.unlockExpired) set({ ...state, unlockExpired: true });
  },
  /** F5 báo lỗi lưu: màn khóa quay về Xem trước, nơi hiện biểu ngữ lỗi (dữ liệu soạn vẫn giữ nguyên). */
  flagLockError(lockError: LockError) {
    set({ ...state, lockError });
  },
  clearLockError() {
    if (state.lockError !== null) set({ ...state, lockError: null });
  },
  /** Bỏ toàn bộ dữ liệu đang soạn (khi chọn "Bỏ", khi rời luồng, sau khi khóa xong ở F5). */
  reset() {
    set(EMPTY_DRAFT);
  },
};

export function useCreateDraft(): CreateDraft {
  return useSyncExternalStore(createSession.subscribe, createSession.get, createSession.get);
}
