import { getStatus, isCapsuleType } from './capsule';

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
