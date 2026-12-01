import type { CapsuleStatusInfo } from '@/data/capsule-repository';
import { capsuleIdFromData, resolveNotificationTarget } from './resolve-target';

const NOW = 1_800_000_000_000;
const info = (over: Partial<CapsuleStatusInfo>): CapsuleStatusInfo => ({
  id: 'abc',
  type: 'goal',
  status: 'locked',
  unlockAt: NOW + 1000,
  openedAt: null,
  ...over,
});

describe('resolveNotificationTarget (AC 7.5, E1-E3)', () => {
  it('hộp ready -> mở hộp', () => {
    expect(resolveNotificationTarget(info({ status: 'ready' }), NOW)).toEqual({ kind: 'open', id: 'abc' });
  });
  it('hộp locked nhưng đã tới giờ (chưa kịp đồng bộ) -> mở hộp', () => {
    expect(resolveNotificationTarget(info({ unlockAt: NOW - 1 }), NOW)).toEqual({ kind: 'open', id: 'abc' });
  });
  it('hộp ready giữ nguyên dù giờ hệ thống bị chỉnh lùi', () => {
    expect(resolveNotificationTarget(info({ status: 'ready', unlockAt: NOW + 9999 }), NOW).kind).toBe('open');
  });
  it('hộp đã mở (E1) -> Chi tiết trong Lưu trữ', () => {
    expect(resolveNotificationTarget(info({ status: 'opened', openedAt: NOW - 5 }), NOW)).toEqual({
      kind: 'archive-detail',
      id: 'abc',
    });
  });
  it('hộp còn locked (E3) -> Màn hình Chính kèm tấm chưa đến giờ', () => {
    expect(resolveNotificationTarget(info({}), NOW)).toEqual({ kind: 'home', notice: 'locked', id: 'abc' });
  });
  it('hộp không tồn tại (E2) -> Màn hình Chính kèm thông báo ngắn', () => {
    expect(resolveNotificationTarget(null, NOW)).toEqual({ kind: 'home', notice: 'gone' });
  });
});

describe('capsuleIdFromData (E4)', () => {
  it.each([[undefined], [null], ['text'], [42], [{}], [{ capsuleId: 7 }], [{ capsuleId: '' }]])(
    'dữ liệu hỏng %p -> null',
    (data) => {
      expect(capsuleIdFromData(data)).toBeNull();
    },
  );
  it('lấy đúng id', () => {
    expect(capsuleIdFromData({ capsuleId: 'xyz' })).toBe('xyz');
  });
});
