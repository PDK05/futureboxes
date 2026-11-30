import {
  countGraphemes,
  resetSegmenterCache,
  splitGraphemesFallback,
  truncateGraphemes,
} from './graphemes';

const FAMILY = '👨‍👩‍👧‍👦';
const FLAG_VN = '🇻🇳';
const THUMB_TONE = '👍🏽';
const KEYCAP = '1️⃣';
const VI_COMBINING = 'ế'; // ê + dấu sắc dạng tổ hợp

const samples: [string, number][] = [
  ['', 0],
  ['abc', 3],
  ['😀', 1],
  [FAMILY, 1],
  [FLAG_VN, 1],
  [FLAG_VN + FLAG_VN, 2],
  [THUMB_TONE, 1],
  [KEYCAP, 1],
  [VI_COMBINING, 1],
  ['a😀b', 3],
  ['\r\n', 1],
];

describe('đếm ký tự hiển thị', () => {
  beforeEach(() => resetSegmenterCache());

  it.each(samples)('countGraphemes(%j) = %i', (text, expected) => {
    expect(countGraphemes(text)).toBe(expected);
  });

  it.each(samples)('phương án dự phòng cho %j = %i', (text, expected) => {
    expect(splitGraphemesFallback(text)).toHaveLength(expected);
  });

  it('dùng phương án dự phòng khi không có Intl.Segmenter', () => {
    const intl = Intl as unknown as { Segmenter?: unknown };
    const original = intl.Segmenter;
    intl.Segmenter = undefined;
    resetSegmenterCache();
    try {
      expect(countGraphemes(FAMILY.repeat(2000))).toBe(2000);
    } finally {
      intl.Segmenter = original;
      resetSegmenterCache();
    }
  });

  it('truncateGraphemes không cắt giữa cụm ghép', () => {
    expect(truncateGraphemes(FAMILY + FAMILY + 'x', 2)).toBe(FAMILY + FAMILY);
    expect(truncateGraphemes('abc', 5)).toBe('abc');
  });
});
