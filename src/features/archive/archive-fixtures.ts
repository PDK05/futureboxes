import type { ArchiveItem } from '@/domain/capsule';
import type { CapsuleDetailContent } from './capsule-detail-view';

// Dữ liệu mẫu CHỈ cho test giao diện (ArchiveView, CapsuleDetailView); màn thật đọc từ SQLite qua use-archive / use-capsule-detail.
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 9, 0, 0).getTime();

export const MOCK_ARCHIVE_ITEMS: readonly ArchiveItem[] = [
  { id: 'mock-goal', type: 'goal', createdAt: d(2026, 11, 29), openedAt: d(2027, 11, 29), reflectionAnswer: true, preview: 'Gửi bạn của một năm sau. Hy vọng bạn đã hoàn thành mục tiêu chạy bộ mỗi sáng.' },
  { id: 'mock-emotion', type: 'emotion', createdAt: d(2026, 11, 15), openedAt: d(2027, 11, 15), reflectionAnswer: false, preview: 'Hôm nay cảm xúc có chút chông chênh, mình viết lại để sau này đọc.' },
  { id: 'mock-decision', type: 'decision', createdAt: d(2026, 11, 10), openedAt: d(2027, 11, 10), reflectionAnswer: 4, preview: 'Mình quyết định chuyển sang công việc mới vào đầu năm sau.' },
  { id: 'mock-memory', type: 'memory', createdAt: d(2026, 11, 1), openedAt: d(2027, 11, 1), reflectionAnswer: null, preview: '' },
];

const GOAL_TEXT =
  'Hôm nay là mốc thời gian đã hẹn.\nMình viết chiếc hộp này để nhắc nhở bản thân về sự kiên định, rằng mọi nỗ lực nhỏ mỗi ngày đều sẽ đơm hoa kết trái theo cách tuyệt vời nhất.';

export const MOCK_DETAILS: Readonly<Record<string, CapsuleDetailContent>> = {
  'mock-goal': { type: 'goal', content: GOAL_TEXT, createdAt: d(2026, 11, 29), openedAt: d(2027, 11, 29), photoUris: [], reflectionQuestion: 'Bạn đã đạt được mục tiêu chưa?', reflectionAnswer: true },
  'mock-emotion': { type: 'emotion', content: 'Hôm nay cảm xúc có chút chông chênh, mình viết lại để sau này đọc.', createdAt: d(2026, 11, 15), openedAt: d(2027, 11, 15), photoUris: [], reflectionQuestion: 'Cảm xúc này đã qua chưa?', reflectionAnswer: false },
  'mock-decision': { type: 'decision', content: 'Mình quyết định chuyển sang công việc mới vào đầu năm sau.', createdAt: d(2026, 11, 10), openedAt: d(2027, 11, 10), photoUris: [], reflectionQuestion: 'Quyết định này đúng đến mức nào?', reflectionAnswer: 4 },
  'mock-memory': { type: 'memory', content: 'Chuyến đi biển cuối tuần, nắng đẹp và gió mát.', createdAt: d(2026, 11, 1), openedAt: d(2027, 11, 1), photoUris: [], reflectionQuestion: null, reflectionAnswer: null },
};
