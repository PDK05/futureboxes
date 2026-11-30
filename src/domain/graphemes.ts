/**
 * Đếm "ký tự hiển thị" (grapheme): 👨‍👩‍👧‍👦 tính là 1, không phải 7 điểm mã (Q1 trong design/ERD.md).
 *
 * Dùng `Intl.Segmenter` nếu động cơ JS có; Hermes có thể chưa hỗ trợ nên có phương án dự phòng
 * tự viết, đủ cho biểu tượng cảm xúc ghép, dấu kết hợp (tiếng Việt dạng tổ hợp) và cặp cờ.
 */

const ZWJ = 0x200d;

function isExtender(cp: number): boolean {
  return (
    (cp >= 0x0300 && cp <= 0x036f) || // dấu kết hợp
    (cp >= 0x1ab0 && cp <= 0x1aff) ||
    (cp >= 0x1dc0 && cp <= 0x1dff) ||
    (cp >= 0x20d0 && cp <= 0x20ff) || // gồm U+20E3 (khung phím)
    (cp >= 0xfe00 && cp <= 0xfe0f) || // bộ chọn biến thể
    (cp >= 0xfe20 && cp <= 0xfe2f) ||
    (cp >= 0x1f3fb && cp <= 0x1f3ff) || // sắc da
    (cp >= 0xe0020 && cp <= 0xe007f) || // thẻ (cờ vùng)
    cp === ZWJ
  );
}

function isRegionalIndicator(cp: number): boolean {
  return cp >= 0x1f1e6 && cp <= 0x1f1ff;
}

/** Tách thành các cụm ký tự hiển thị bằng quy tắc đơn giản (không cần Intl.Segmenter). */
export function splitGraphemesFallback(text: string): string[] {
  const clusters: string[] = [];
  let current = '';
  let lastCp = -1;
  let riCount = 0;

  for (const ch of text) {
    const cp = ch.codePointAt(0) as number;
    const joins =
      current !== '' &&
      (isExtender(cp) ||
        lastCp === ZWJ ||
        (lastCp === 0x0d && cp === 0x0a) ||
        (isRegionalIndicator(cp) && riCount % 2 === 1));
    if (joins) {
      current += ch;
    } else {
      if (current !== '') clusters.push(current);
      current = ch;
      riCount = 0;
    }
    if (isRegionalIndicator(cp)) riCount += 1;
    lastCp = cp;
  }
  if (current !== '') clusters.push(current);
  return clusters;
}

type SegmenterCtor = new (
  locale?: string | string[],
  options?: { granularity: 'grapheme' },
) => { segment(input: string): Iterable<{ segment: string }> };

let cachedSegmenter: InstanceType<SegmenterCtor> | null | undefined;

function getSegmenter(): InstanceType<SegmenterCtor> | null {
  if (cachedSegmenter !== undefined) return cachedSegmenter;
  try {
    const Ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
    cachedSegmenter = Ctor ? new Ctor(undefined, { granularity: 'grapheme' }) : null;
  } catch {
    cachedSegmenter = null;
  }
  return cachedSegmenter;
}

/** Cho test: xóa bộ nhớ đệm để dò lại Intl.Segmenter. */
export function resetSegmenterCache(): void {
  cachedSegmenter = undefined;
}

export function splitGraphemes(text: string): string[] {
  const segmenter = getSegmenter();
  if (!segmenter) return splitGraphemesFallback(text);
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

export function countGraphemes(text: string): number {
  return splitGraphemes(text).length;
}

/** Cắt giữ tối đa `max` ký tự hiển thị, không cắt giữa một cụm. */
export function truncateGraphemes(text: string, max: number): string {
  const parts = splitGraphemes(text);
  return parts.length <= max ? text : parts.slice(0, max).join('');
}

/** Có đang dùng Intl.Segmenter không (để báo cáo/ghi nhật ký). */
export function hasNativeSegmenter(): boolean {
  return getSegmenter() !== null;
}
