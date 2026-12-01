import type { Rating } from '@/domain/capsule';
import { formatDateOnly } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import type { IconName } from '@/theme';

/** Bốn biến thể hiệu ứng (celebration.md mục 2): chúc mừng, trung tính, động viên, hoài niệm. */
export type CelebrationVariant = 'cheer' | 'neutral' | 'encourage' | 'nostalgia';

/** Câu trả lời đã chọn: Có/Không (boolean) hoặc điểm 1-5 (cùng kiểu `ReflectionAnswer` của F9). */
export type CelebrationAnswer = boolean | Rating;

/**
 * Chọn biến thể theo câu trả lời (AC 10.1-10.3): Có hoặc 4-5 -> chúc mừng; điểm 3 -> trung tính;
 * Không hoặc 1-2 -> động viên. Kỷ niệm không có câu trả lời: dùng `nostalgia` trực tiếp (AC 10.4).
 */
export function variantForAnswer(answer: CelebrationAnswer): CelebrationVariant {
  if (answer === true) return 'cheer';
  if (answer === false) return 'encourage';
  if (answer >= 4) return 'cheer';
  if (answer === 3) return 'neutral';
  return 'encourage';
}

export type HapticKind = 'success' | 'light';

export type VariantConfig = {
  /** Tổng thời lượng (ms) gồm vào 400, giữ, ra 300 (AC 10.5: 2-3 giây). */
  durationMs: number;
  icon: IconName;
  haptic: HapticKind;
  /** Số hạt tối đa (chúc mừng 40, còn lại 20; giảm nửa trên máy yếu). */
  particles: number;
};

export const VARIANT_CONFIG: Record<CelebrationVariant, VariantConfig> = {
  cheer: { durationMs: 2800, icon: 'trophy', haptic: 'success', particles: 40 },
  neutral: { durationMs: 2200, icon: 'scale', haptic: 'light', particles: 18 },
  encourage: { durationMs: 2600, icon: 'heart', haptic: 'light', particles: 18 },
  nostalgia: { durationMs: 2800, icon: 'camera', haptic: 'light', particles: 18 },
};

/** Giảm chuyển động: biểu tượng tĩnh + lời nhắn khoảng 1,5 giây (E9). */
export const REDUCED_DURATION_MS = 1500;
/** Có trình đọc màn hình: kéo dài tối đa 4 giây (celebration.md mục 7). */
export const SCREEN_READER_DURATION_MS = 4000;
/** Vào 400 ms, ra 300 ms (celebration.md mục 4). */
export const ENTER_MS = 400;
export const EXIT_MS = 300;
/** Mờ chéo sang màn Chi tiết sau khi hiệu ứng xong hoặc bị bỏ qua. */
export const CROSSFADE_MS = 250;
/** Gợi ý "Chạm để bỏ qua" mờ dần sau khoảng 1 giây. */
export const HINT_FADE_AT_MS = 1000;

/** Thời lượng thực tế theo cài đặt trợ năng. */
export function effectiveDuration(variant: CelebrationVariant, opts: { reducedMotion: boolean; screenReader: boolean }): number {
  if (opts.reducedMotion) return REDUCED_DURATION_MS;
  const base = VARIANT_CONFIG[variant].durationMs;
  return opts.screenReader ? Math.max(base, SCREEN_READER_DURATION_MS) : base;
}

/** Lời nhắn chính thức (GĐ-CE1). Hoài niệm: "Một kỷ niệm từ 29/11/2026." theo ngày tạo. */
export function celebrationMessage(variant: CelebrationVariant, createdAt?: number): string {
  switch (variant) {
    case 'cheer':
      return vi.celebration.cheer;
    case 'neutral':
      return vi.celebration.neutral;
    case 'encourage':
      return vi.celebration.encourage;
    case 'nostalgia':
      return createdAt === undefined ? vi.celebration.nostalgiaNoDate : vi.celebration.nostalgia(formatDateOnly(createdAt));
  }
}

/** Mô tả cho nút trợ năng "Tiếp tục" / "Bỏ qua" ở lớp bắt chạm. */
export type CelebrationRequest = { variant: CelebrationVariant; message: string };

export function requestForAnswer(answer: CelebrationAnswer): CelebrationRequest {
  const variant = variantForAnswer(answer);
  return { variant, message: celebrationMessage(variant) };
}

export function requestForNostalgia(createdAt?: number): CelebrationRequest {
  return { variant: 'nostalgia', message: celebrationMessage('nostalgia', createdAt) };
}

/**
 * Hạt giả ngẫu nhiên có hạt giống cố định: cùng `seed` cho cùng dãy, để hiệu ứng ổn định giữa các lần chạy
 * và test không phụ thuộc `Math.random`. Trả số trong [0, 1).
 */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
