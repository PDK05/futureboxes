import type { Capsule } from '@/domain/capsule';
import { continueStep, toOpenContent } from './open-decision';

const base = { id: 'a', status: 'ready', createdAt: 5, unlockAt: 9, openedAt: null, notificationId: null } as const;
const photo = (position: 0 | 1 | 2, relativePath: string) => ({
  id: position,
  capsuleId: 'a',
  position,
  relativePath,
  width: 1,
  height: 1,
});

describe('continueStep', () => {
  it.each([
    ['emotion', 'reflect'],
    ['goal', 'reflect'],
    ['decision', 'reflect'],
    ['memory', 'record'],
  ] as const)('%s -> %s', (type, step) => {
    expect(continueStep(type)).toBe(step);
  });
});

describe('toOpenContent', () => {
  const capsule: Capsule = {
    ...base,
    type: 'goal',
    content: 'Dòng 1\nDòng 2',
    reflectionQuestion: 'Đạt chưa?',
    reflectionAnswer: null,
    photos: [photo(2, 'capsules/a/c.jpg'), photo(0, 'capsules/a/a.jpg'), photo(1, 'bad')],
  };

  const toUri = (p: string) => {
    if (p === 'bad') throw new Error('đường dẫn hỏng');
    return `file:///${p}`;
  };

  it('giữ nguyên nội dung, sắp ảnh theo vị trí, ảnh hỏng thành URI giữ chỗ (E4)', () => {
    expect(toOpenContent(capsule, toUri, 'file:///broken')).toEqual({
      type: 'goal',
      content: 'Dòng 1\nDòng 2',
      createdAt: 5,
      photoUris: ['file:///capsules/a/a.jpg', 'file:///broken', 'file:///capsules/a/c.jpg'],
    });
  });

  it('hộp không ảnh -> danh sách rỗng', () => {
    expect(toOpenContent({ ...capsule, photos: [] }, toUri).photoUris).toEqual([]);
  });
});
