import { getCardStatus, getStatus, isCapsuleType } from './capsule';

const base = { status: 'locked' as const, openedAt: null, unlockAt: 1000 };

describe('getStatus', () => {
  it('locked khi chưa tới giờ', () => {
    expect(getStatus(base, 999)).toBe('locked');
  });

  it('ready đúng tại unlockAt (biên) và sau đó', () => {
    expect(getStatus(base, 1000)).toBe('ready');
    expect(getStatus(base, 5000)).toBe('ready');
  });

  it('giữ ready khi giờ hệ thống bị chỉnh lùi (F1 E8)', () => {
    expect(getStatus({ ...base, status: 'ready' }, 10)).toBe('ready');
  });

  it('opened khi có openedAt hoặc status opened', () => {
    expect(getStatus({ ...base, openedAt: 1200 }, 10)).toBe('opened');
    expect(getStatus({ ...base, status: 'opened', openedAt: 1200 }, 5000)).toBe('opened');
  });
});

describe('isCapsuleType', () => {
  it('chỉ nhận 4 loại hợp lệ', () => {
    for (const t of ['emotion', 'goal', 'memory', 'decision']) expect(isCapsuleType(t)).toBe(true);
    for (const t of ['', 'Goal', 'abc', undefined, null, 1, ['goal']]) expect(isCapsuleType(t)).toBe(false);
  });
});

describe('getCardStatus (F6 E6)', () => {
  const card = { id: 'a', type: 'goal' as const, status: 'locked' as const, unlockAt: 1000, createdAt: 0 };
  it('theo giờ hiện tại khi chưa ghi nhớ', () => {
    expect(getCardStatus(card, 999, new Set())).toBe('locked');
    expect(getCardStatus(card, 1000, new Set())).toBe('ready');
  });
  it('hộp đã ghi nhớ ready giữ nguyên ready khi giờ chỉnh lùi', () => {
    expect(getCardStatus(card, 0, new Set(['a']))).toBe('ready');
  });
  it('cột status = ready trong DB luôn là ready', () => {
    expect(getCardStatus({ ...card, status: 'ready' }, 0, new Set())).toBe('ready');
  });
});
