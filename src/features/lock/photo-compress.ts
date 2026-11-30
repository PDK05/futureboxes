import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Cạnh dài tối đa sau khi nén (F5 E2, PRD §5). */
export const PHOTO_MAX_EDGE = 2048;
export const PHOTO_JPEG_QUALITY = 0.8;

export interface PhotoSize {
  width: number;
  height: number;
}

/**
 * Kích thước đích: giữ tỉ lệ, cạnh dài ≤ `maxEdge`, ảnh nhỏ hơn thì giữ nguyên (không phóng to).
 * Trả `null` khi không cần đổi kích thước.
 */
export function computeTargetSize(source: PhotoSize, maxEdge: number = PHOTO_MAX_EDGE): PhotoSize | null {
  const longest = Math.max(source.width, source.height);
  if (!(longest > maxEdge) || source.width <= 0 || source.height <= 0) return null;
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(source.width * scale)),
    height: Math.max(1, Math.round(source.height * scale)),
  };
}

export interface CompressedPhoto extends PhotoSize {
  /** Tệp JPEG tạm trong bộ nhớ đệm; chép vào thư mục hộp rồi có thể xóa. */
  uri: string;
}

/**
 * Nén một ảnh: thu nhỏ khi cạnh dài > 2048 px, luôn xuất JPEG chất lượng 80%.
 * Ảnh PNG trong suốt thành nền đặc khi sang JPEG (F5 E16, chấp nhận ở v1).
 * Ném lỗi khi không đọc/nén được.
 */
export async function compressPhoto(uri: string, source: PhotoSize): Promise<CompressedPhoto> {
  const context = ImageManipulator.manipulate(uri);
  try {
    const target = computeTargetSize(source);
    if (target) {
      // Chỉ đặt cạnh dài; cạnh kia tự tính theo tỉ lệ.
      context.resize(source.width >= source.height ? { width: target.width } : { height: target.height });
    }
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ compress: PHOTO_JPEG_QUALITY, format: SaveFormat.JPEG });
      return { uri: result.uri, width: result.width, height: result.height };
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
