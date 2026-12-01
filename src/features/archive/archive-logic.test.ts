import type { CapsuleStatusInfo } from '@/data/capsule-repository';
import type { ArchiveItem, Capsule } from '@/domain/capsule';
import { mergeArchivePages, reloadPageSize } from './archive-paging';
import { ARCHIVE_NOTICE_OPEN_ERROR, noticeFromParams } from './archive-notice';
import { parseEntrance, resolveDetailEntry, toDetailContent } from './detail-model';

const item = (id: string): ArchiveItem => ({ id, type: 'goal', createdAt: 1, openedAt: 2, reflectionAnswer: true, preview: '' });

describe('mergeArchivePages / reloadPageSize', () => {
  it('nối trang mới, bỏ trùng id, giữ thứ tự', () => {
    const merged = mergeArchivePages([item('a'), item('b')], [item('b'), item('c')]);
    expect(merged.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });
  it('trang rỗng giữ nguyên', () => {
    expect(mergeArchivePages([item('a')], [])).toHaveLength(1);
  });
  it('cỡ trang tải lại: tối thiểu 20, đủ phủ số hộp đã tải', () => {
    expect(reloadPageSize(0)).toBe(20);
    expect(reloadPageSize(20)).toBe(20);
    expect(reloadPageSize(60)).toBe(60);
  });
});

describe('noticeFromParams', () => {
  it('nhận open-error kèm nonce', () => {
    expect(noticeFromParams({ notice: ARCHIVE_NOTICE_OPEN_ERROR, n: '123' })).toEqual({ text: 'Không mở được hộp', nonce: 123 });
  });
  it('nonce hỏng/thiếu -> 0; tham số lạ -> null', () => {
    expect(noticeFromParams({ notice: ARCHIVE_NOTICE_OPEN_ERROR, n: 'x' })?.nonce).toBe(0);
    expect(noticeFromParams({ notice: ARCHIVE_NOTICE_OPEN_ERROR })?.nonce).toBe(0);
    expect(noticeFromParams({ notice: 'khac' })).toBeNull();
    expect(noticeFromParams({})).toBeNull();
  });
});

describe('parseEntrance', () => {
  it('chỉ celebration đổi cách vào', () => {
    expect(parseEntrance('celebration')).toBe('celebration');
    expect(parseEntrance(['celebration'])).toBe('celebration');
    expect(parseEntrance('list')).toBe('list');
    expect(parseEntrance('lạ')).toBe('list');
    expect(parseEntrance(undefined)).toBe('list');
  });
});

describe('resolveDetailEntry (E10, GĐ11.2)', () => {
  const info = (status: CapsuleStatusInfo['status'], unlockAt = 100, openedAt: number | null = null): CapsuleStatusInfo => ({
    id: 'c1',
    type: 'goal',
    status,
    unlockAt,
    openedAt,
  });
  it('opened -> hiện', () => {
    expect(resolveDetailEntry(info('opened', 100, 150), 200)).toEqual({ kind: 'show' });
  });
  it('không tồn tại -> Lưu trữ + thông báo', () => {
    expect(resolveDetailEntry(null, 200)).toEqual({ kind: 'archive-notice' });
  });
  it('ready (hoặc locked đã tới giờ) -> Mở hộp', () => {
    expect(resolveDetailEntry(info('ready'), 200)).toEqual({ kind: 'leave', target: { kind: 'open', id: 'c1' } });
    expect(resolveDetailEntry(info('locked', 100), 200)).toEqual({ kind: 'leave', target: { kind: 'open', id: 'c1' } });
  });
  it('locked chưa tới giờ -> Chính + tấm chưa đến giờ', () => {
    expect(resolveDetailEntry(info('locked', 300), 200)).toEqual({
      kind: 'leave',
      target: { kind: 'home', notice: 'locked', id: 'c1' },
    });
  });
});

describe('toDetailContent', () => {
  const base = {
    id: 'c1',
    status: 'opened',
    content: 'Nội dung',
    createdAt: 1,
    unlockAt: 2,
    openedAt: 3,
    notificationId: null,
    type: 'decision',
    reflectionQuestion: 'Đúng không?',
    reflectionAnswer: 4,
    photos: [
      { id: 2, capsuleId: 'c1', position: 1, relativePath: 'capsules/c1/photo-1.jpg', width: 1, height: 1 },
      { id: 1, capsuleId: 'c1', position: 0, relativePath: 'capsules/c1/photo-0.jpg', width: 1, height: 1 },
    ],
  } as Capsule;
  const toUri = (p: string) => `file:///doc/${p}`;

  it('ghép nội dung, câu hỏi, câu trả lời; ảnh sắp theo vị trí và đổi sang URI đầy đủ', () => {
    expect(toDetailContent(base, toUri)).toEqual({
      type: 'decision',
      content: 'Nội dung',
      createdAt: 1,
      openedAt: 3,
      photoUris: ['file:///doc/capsules/c1/photo-0.jpg', 'file:///doc/capsules/c1/photo-1.jpg'],
      reflectionQuestion: 'Đúng không?',
      reflectionAnswer: 4,
    });
  });
  it('đường dẫn ảnh hỏng -> URI giữ chỗ, không làm hỏng cả màn', () => {
    const bad = (p: string) => {
      if (p.endsWith('photo-1.jpg')) throw new Error('bad');
      return toUri(p);
    };
    expect(toDetailContent(base, bad).photoUris[1]).toBe('file:///khong-ton-tai.jpg');
  });
  it('thiếu opened_at -> ném lỗi (dữ liệu hỏng)', () => {
    expect(() => toDetailContent({ ...base, openedAt: null } as Capsule, toUri)).toThrow();
  });
});
