import {
  REDUCED_DURATION_MS,
  VARIANT_CONFIG,
  celebrationMessage,
  effectiveDuration,
  requestForAnswer,
  requestForNostalgia,
  seeded,
  variantForAnswer,
  type CelebrationVariant,
} from './celebration-model';

describe('variantForAnswer (AC 10.1-10.3)', () => {
  it.each([
    [true, 'cheer'],
    [false, 'encourage'],
    [5, 'cheer'],
    [4, 'cheer'],
    [3, 'neutral'],
    [2, 'encourage'],
    [1, 'encourage'],
  ] as const)('%s -> %s', (answer, variant) => {
    expect(variantForAnswer(answer)).toBe(variant);
  });
});

describe('lời nhắn (GĐ-CE1)', () => {
  it('đúng câu chữ chính thức của từng biến thể', () => {
    expect(requestForAnswer(true).message).toBe('Tuyệt vời! Bạn đã làm được.');
    expect(requestForAnswer(3).message).toBe('Mọi trải nghiệm đều đáng giá.');
    expect(requestForAnswer(1).message).toBe('Không sao cả, bạn đã dũng cảm nhìn lại.');
  });

  it('hoài niệm: "Một kỷ niệm từ 29/11/2026." theo ngày tạo', () => {
    const created = new Date(2026, 10, 29, 8, 0, 0).getTime();
    expect(requestForNostalgia(created)).toEqual({ variant: 'nostalgia', message: 'Một kỷ niệm từ 29/11/2026.' });
    expect(celebrationMessage('nostalgia')).toBe('Một kỷ niệm của bạn.');
  });

  it('lời nhắn dưới 60 ký tự', () => {
    for (const a of [true, false, 1, 3, 5] as const) expect(requestForAnswer(a).message.length).toBeLessThan(60);
  });
});

describe('thời lượng (AC 10.5)', () => {
  const variants = Object.keys(VARIANT_CONFIG) as CelebrationVariant[];

  it('mỗi biến thể 2-3 giây', () => {
    for (const v of variants) {
      expect(VARIANT_CONFIG[v].durationMs).toBeGreaterThanOrEqual(2000);
      expect(VARIANT_CONFIG[v].durationMs).toBeLessThanOrEqual(3000);
    }
  });

  it('số hạt: chúc mừng tối đa 40, còn lại tối đa 20', () => {
    expect(VARIANT_CONFIG.cheer.particles).toBeLessThanOrEqual(40);
    for (const v of ['neutral', 'encourage', 'nostalgia'] as const) expect(VARIANT_CONFIG[v].particles).toBeLessThanOrEqual(20);
  });

  it('Giảm chuyển động: 1,5 giây; trình đọc màn hình: tối đa 4 giây', () => {
    expect(effectiveDuration('cheer', { reducedMotion: true, screenReader: true })).toBe(REDUCED_DURATION_MS);
    expect(effectiveDuration('cheer', { reducedMotion: false, screenReader: true })).toBe(4000);
    expect(effectiveDuration('neutral', { reducedMotion: false, screenReader: false })).toBe(2200);
  });
});

describe('seeded', () => {
  it('cùng hạt giống cho cùng dãy, giá trị trong [0, 1)', () => {
    const a = seeded(7);
    const b = seeded(7);
    for (let i = 0; i < 50; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});
