import {
  CapsuleRow,
  PhotoRow,
  buildPhotoPath,
  decodeAnswer,
  encodeAnswer,
  nextArchiveCursor,
  rowToArchiveItem,
  rowToCapsule,
  rowToPendingCard,
} from './mappers';

const row = (overrides: Partial<CapsuleRow> = {}): CapsuleRow => ({
  id: 'id-1',
  type: 'goal',
  status: 'locked',
  content: 'Nội dung',
  reflection_question: 'Đạt chưa?',
  reflection_answer: null,
  created_at: 100,
  unlock_at: 200,
  opened_at: null,
  notification_id: 'capsule-id-1',
  ...overrides,
});

const photoRow = (position: number): PhotoRow => ({
  id: position + 1,
  capsule_id: 'id-1',
  position,
  relative_path: `capsules/id-1/photo-${position}.jpg`,
  width: 10,
  height: 20,
});

describe('mã hóa câu trả lời', () => {
  it('Cảm xúc/Mục tiêu: Có = 1, Không = 0', () => {
    expect(encodeAnswer('goal', true)).toBe(1);
    expect(encodeAnswer('emotion', false)).toBe(0);
    expect(decodeAnswer('goal', 1)).toBe(true);
    expect(decodeAnswer('emotion', 0)).toBe(false);
  });

  it('Quyết định 1-5 và Kỷ niệm null', () => {
    expect(encodeAnswer('decision', 4)).toBe(4);
    expect(decodeAnswer('decision', 4)).toBe(4);
    expect(encodeAnswer('memory', null)).toBeNull();
    expect(decodeAnswer('memory', 1)).toBeNull();
  });

  it('dữ liệu hỏng giải mã thành null', () => {
    expect(decodeAnswer('goal', 7)).toBeNull();
    expect(decodeAnswer('decision', 9)).toBeNull();
    expect(decodeAnswer('decision', null)).toBeNull();
  });
});

describe('rowToCapsule', () => {
  it('snake_case -> camelCase, sắp ảnh theo vị trí', () => {
    const capsule = rowToCapsule(row(), [photoRow(1), photoRow(0)]);
    expect(capsule).toMatchObject({
      id: 'id-1',
      type: 'goal',
      reflectionQuestion: 'Đạt chưa?',
      reflectionAnswer: null,
      createdAt: 100,
      unlockAt: 200,
      openedAt: null,
      notificationId: 'capsule-id-1',
    });
    expect(capsule.photos.map((p) => p.position)).toEqual([0, 1]);
    expect(capsule.photos[0]).toMatchObject({
      capsuleId: 'id-1',
      relativePath: 'capsules/id-1/photo-0.jpg',
    });
  });

  it('hộp đã mở có câu trả lời đúng kiểu', () => {
    const goal = rowToCapsule(row({ status: 'opened', opened_at: 300, reflection_answer: 1 }));
    expect(goal.reflectionAnswer).toBe(true);
    const decision = rowToCapsule(
      row({ type: 'decision', status: 'opened', opened_at: 300, reflection_answer: 5 }),
    );
    expect(decision.reflectionAnswer).toBe(5);
  });

  it('Kỷ niệm không có câu hỏi', () => {
    const memory = rowToCapsule(row({ type: 'memory', reflection_question: null }));
    expect(memory.reflectionQuestion).toBeNull();
    expect(memory.reflectionAnswer).toBeNull();
  });
});

describe('thẻ, lưu trữ, con trỏ', () => {
  it('rowToPendingCard không có nội dung', () => {
    const card = rowToPendingCard({
      id: 'a',
      type: 'goal',
      status: 'ready',
      unlock_at: 2,
      created_at: 1,
    });
    expect(card).toEqual({ id: 'a', type: 'goal', status: 'ready', unlockAt: 2, createdAt: 1 });
  });

  it('rowToArchiveItem + nextArchiveCursor', () => {
    const item = rowToArchiveItem({
      id: 'a',
      type: 'decision',
      created_at: 1,
      opened_at: 5,
      reflection_answer: 3,
      preview: 'xin chào',
    });
    expect(item).toMatchObject({ openedAt: 5, reflectionAnswer: 3, preview: 'xin chào' });
    expect(nextArchiveCursor([item])).toEqual({ openedAt: 5, createdAt: 1, id: 'a' });
    expect(nextArchiveCursor([])).toBeNull();
  });

  it('buildPhotoPath', () => {
    expect(buildPhotoPath('abc', 2)).toBe('capsules/abc/photo-2.jpg');
  });
});
