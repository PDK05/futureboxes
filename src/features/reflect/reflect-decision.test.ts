import { CapsuleNotFoundError, type CapsuleStatusInfo } from '@/data/capsule-repository';
import { resolveReflectEntry, submitFailure, submitOutcome } from './reflect-decision';

const NOW = 1_000_000;
const info = (over: Partial<CapsuleStatusInfo> = {}): CapsuleStatusInfo => ({
  id: 'a',
  type: 'goal',
  status: 'ready',
  unlockAt: NOW - 1,
  openedAt: null,
  ...over,
});

describe('resolveReflectEntry', () => {
  it.each(['emotion', 'goal', 'decision'] as const)('%s ready: hiện màn', (type) => {
    expect(resolveReflectEntry(info({ type }), NOW)).toEqual({ kind: 'show', type });
  });

  it('locked trong DB nhưng đã tới giờ: coi là ready, hiện màn', () => {
    expect(resolveReflectEntry(info({ status: 'locked', unlockAt: NOW }), NOW)).toEqual({ kind: 'show', type: 'goal' });
  });

  it('Kỷ niệm ready: về màn Mở hộp, không hiện màn tự đánh giá', () => {
    expect(resolveReflectEntry(info({ type: 'memory' }), NOW)).toEqual({ kind: 'leave', target: { kind: 'open', id: 'a' } });
  });

  it('chưa tới giờ: về Chính + tấm chưa đến giờ', () => {
    expect(resolveReflectEntry(info({ status: 'locked', unlockAt: NOW + 1 }), NOW)).toEqual({
      kind: 'leave',
      target: { kind: 'home', notice: 'locked', id: 'a' },
    });
  });

  it('đã opened: sang Chi tiết', () => {
    expect(resolveReflectEntry(info({ status: 'opened', openedAt: NOW - 5 }), NOW)).toEqual({
      kind: 'leave',
      target: { kind: 'archive-detail', id: 'a' },
    });
  });

  it('không tồn tại: về Chính + thông báo gone', () => {
    expect(resolveReflectEntry(null, NOW)).toEqual({ kind: 'leave', target: { kind: 'home', notice: 'gone' } });
  });
});

describe('submitOutcome / submitFailure', () => {
  it('opened -> phát hiệu ứng; unchanged -> không ghi đè, không hiệu ứng', () => {
    expect(submitOutcome('opened')).toEqual({ kind: 'celebrate' });
    expect(submitOutcome('unchanged')).toEqual({ kind: 'already-opened' });
  });
  it('hộp bị xóa -> gone; lỗi khác -> error (Thử lại)', () => {
    expect(submitFailure(new CapsuleNotFoundError('a'))).toEqual({ kind: 'gone' });
    expect(submitFailure(new Error('disk full'))).toEqual({ kind: 'error' });
  });
});
