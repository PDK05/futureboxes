// F10 tích hợp với DB thật (node:sqlite) và lớp phủ THẬT: F9 -> hiệu ứng -> Chi tiết, F8 Kỷ niệm -> hoài niệm -> Chi tiết,
// bỏ qua (E8), chạm thông báo hộp khác lúc đang xem (E11), tắt ứng dụng giữa hiệu ứng (E5, E12).
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { NotificationResponse } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';

import { DAY, T0, createMigratedDb, record, uuid } from '../../../test/helpers';
import { renderWithProviders } from '../../../test/render';
import type { NodeSqliteAdapter } from '../../../test/sqlite-adapter';
import { createCapsule } from '@/data/capsule-repository';
import { formatDateOnly } from '@/domain/format-date';
import { createResponseProcessor } from '@/features/notifications/use-notification-observer';
import { useOpenCapsule } from '@/features/open/use-open-capsule';
import { useReflect } from '@/features/reflect/use-reflect';
import { CelebrationHost } from './celebration-host';
import { getActive, resetCelebrationStore } from './celebration-store';

const mockDb: { db: NodeSqliteAdapter | null } = { db: null };
const mockNow = { value: 0 };
const mockDisable = jest.fn();
jest.mock('@/data/db', () => ({ getDatabase: () => Promise.resolve(mockDb.db) }));
jest.mock('@/data/photo-storage', () => ({
  deleteCapsulePhotos: jest.fn(() => true),
  toAbsoluteUri: (p: string) => `file:///doc/${p}`,
}));
jest.mock('@/lib/clock', () => ({ nowMs: () => mockNow.value }));
jest.mock('expo-router', () => ({
  router: {
    canGoBack: jest.fn(() => true),
    canDismiss: jest.fn(() => true),
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    navigate: jest.fn(),
    dismissAll: jest.fn(),
  },
  usePreventRemove: jest.fn(() => mockDisable),
}));
jest.mock('expo-notifications', () => ({
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  clearLastNotificationResponse: jest.fn(),
  DEFAULT_ACTION_IDENTIFIER: 'default',
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const NOW = T0 + 10 * DAY;
let db: NodeSqliteAdapter;

const status = (n: number) =>
  (db.raw.prepare('SELECT status FROM capsules WHERE id = ?').get(uuid(n)) as { status: string }).status;
const detail = (n: number) => ({ pathname: '/archive/[id]', params: { id: uuid(n), entrance: 'celebration' } });
const detailPushCount = (n: number) =>
  jest.mocked(router.push).mock.calls.filter(([arg]) => JSON.stringify(arg) === JSON.stringify(detail(n))).length;
const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

async function seed(n: number, over = {}) {
  await createCapsule(record(n, { unlockAt: T0 + 5 * DAY, ...over }), T0);
}

/** Chạy một hook cùng lớp phủ THẬT trong MỘT cây (như layout gốc), để `screen` thấy cả hai. */
function Harness<T>({ useIt, onValue }: { useIt: () => T; onValue: (value: T) => void }): ReactNode {
  const value = useIt();
  useEffect(() => {
    onValue(value);
  });
  return <CelebrationHost />;
}

async function mount<T>(useIt: () => T) {
  const out: { current: T | null } = { current: null };
  const view = await renderWithProviders(<Harness useIt={useIt} onValue={(value) => {
        out.current = value;
      }} />);
  return { view, out };
}

async function submitReflection(n: number, answer: boolean | 1 | 2 | 3 | 4 | 5) {
  const mounted = await mount(() => useReflect(uuid(n)));
  await waitFor(() => expect(mounted.out.current?.loaded).toBeTruthy());
  await act(async () => mounted.out.current!.onSubmit(answer));
  await waitFor(() => expect(getActive()).not.toBeNull());
  return mounted.view;
}

async function continueMemory(n: number) {
  const mounted = await mount(() => useOpenCapsule(uuid(n)));
  await waitFor(() => expect(mounted.out.current?.status).toBe('ready'));
  await act(async () => mounted.out.current!.onContinue());
  await waitFor(() => expect(getActive()).not.toBeNull());
  return mounted.view;
}

async function tapNotification(n: number) {
  const process = createResponseProcessor({ now: () => NOW, clear: jest.fn(), dismiss: () => Promise.resolve() });
  const response = {
    actionIdentifier: 'default',
    notification: { date: n, request: { identifier: `capsule-${uuid(n)}`, content: { data: { capsuleId: uuid(n) } } } },
  } as unknown as NotificationResponse;
  await act(async () => {
    let finished = false;
    const done = process(response).then(() => {
      finished = true;
    });
    // Bộ xử lý đợi DB rồi nhường một nhịp (setTimeout) cho hook F9 bỏ chặn thoát: đẩy giờ giả tới khi xong.
    while (!finished) {
      await new Promise((resolve) => setImmediate(resolve));
      jest.advanceTimersByTime(5);
    }
    await done;
  });
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  resetCelebrationStore();
  db = await createMigratedDb();
  mockDb.db = db;
  mockNow.value = NOW;
  jest.clearAllMocks();
});
afterEach(() => {
  resetCelebrationStore();
  jest.useRealTimers();
});

describe('F9 -> hiệu ứng -> Chi tiết (AC 9.6, 10.1-10.3, 10.5, 10.7)', () => {
  it.each([
    ['emotion', true, 'Tuyệt vời! Bạn đã làm được.', 2800],
    ['decision', 5, 'Tuyệt vời! Bạn đã làm được.', 2800],
    ['decision', 3, 'Mọi trải nghiệm đều đáng giá.', 2200],
    ['decision', 2, 'Không sao cả, bạn đã dũng cảm nhìn lại.', 2600],
    ['goal', false, 'Không sao cả, bạn đã dũng cảm nhìn lại.', 2600],
  ] as const)(
    '%s trả lời %s: hộp đã opened TRƯỚC hiệu ứng, hiện "%s", tự sang Chi tiết sau %s ms',
    async (type, answer, message, ms) => {
      await seed(1, { type });
      await submitReflection(1, answer);
      expect(screen.getByText(message)).toBeTruthy();
      expect(status(1)).toBe('opened'); // AC 10.7: ghi nhận trước hiệu ứng
      expect(router.push).not.toHaveBeenCalled();
      await advance(ms - 1);
      expect(router.push).not.toHaveBeenCalled();
      await advance(1);
      await waitFor(() => expect(detailPushCount(1)).toBe(1));
      expect(jest.mocked(router.push).mock.calls[0][0]).toBe('/archive');
      expect(router.dismissAll).toHaveBeenCalled();
      await advance(250);
      expect(screen.queryByTestId('celebration-overlay')).toBeNull();
    },
  );

  it('chạm bỏ qua ngay lúc vừa bắt đầu (AC 10.6, E8): sang Chi tiết ngay, hộp opened', async () => {
    await seed(1, { type: 'decision' });
    await submitReflection(1, 4);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('celebration-skip'));
    await waitFor(() => expect(detailPushCount(1)).toBe(1));
    expect(status(1)).toBe('opened');
    expect(mockDisable).toHaveBeenCalled();
  });

  it('chỉ điều hướng một lần dù bỏ qua rồi hết giờ', async () => {
    await seed(1);
    await submitReflection(1, true);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('celebration-skip'));
    await advance(5000);
    expect(detailPushCount(1)).toBe(1);
  });
});

describe('F8 Kỷ niệm -> hoài niệm -> Chi tiết (AC 10.4, 10.7)', () => {
  it('hiện "Một kỷ niệm từ [ngày tạo]." sau khi đã opened, rồi tự sang Chi tiết', async () => {
    await seed(1, { type: 'memory' });
    await continueMemory(1);
    expect(screen.getByText(`Một kỷ niệm từ ${formatDateOnly(T0)}.`)).toBeTruthy();
    expect(status(1)).toBe('opened');
    expect(router.push).not.toHaveBeenCalled();
    await advance(2800);
    await waitFor(() => expect(detailPushCount(1)).toBe(1));
  });

  it('chạm bỏ qua: sang Chi tiết ngay', async () => {
    await seed(1, { type: 'memory' });
    await continueMemory(1);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('celebration-skip'));
    await waitFor(() => expect(detailPushCount(1)).toBe(1));
  });
});

describe('E11: chạm thông báo của hộp KHÁC lúc đang xem hiệu ứng', () => {
  it('F9: gỡ hiệu ứng, điều hướng theo F7 (mở hộp 2), KHÔNG đè sang Chi tiết hộp 1; hộp 1 vẫn opened', async () => {
    await seed(1);
    await seed(2, { type: 'memory' });
    await submitReflection(1, true);
    await tapNotification(2);
    expect(getActive()).toBeNull();
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
    expect(router.dismissAll).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(2) } });
    await advance(5000);
    expect(detailPushCount(1)).toBe(0);
    expect(router.push).toHaveBeenCalledTimes(1);
    // Đã bỏ chặn thoát trước khi dismissAll, nếu không màn tự đánh giá cản việc gỡ.
    expect(mockDisable).toHaveBeenCalled();
    expect(mockDisable.mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(router.dismissAll).mock.invocationCallOrder[0]);
    expect(status(1)).toBe('opened');
    expect(status(2)).toBe('ready');
  });

  it('F8 Kỷ niệm: tương tự, không đè sang Chi tiết', async () => {
    await seed(1, { type: 'memory' });
    await seed(2);
    await continueMemory(1);
    await tapNotification(2);
    expect(getActive()).toBeNull();
    await advance(5000);
    expect(detailPushCount(1)).toBe(0);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(2) } });
    expect(status(1)).toBe('opened');
  });

  it('chạm thông báo khi KHÔNG có hiệu ứng: điều hướng bình thường', async () => {
    await seed(2);
    await renderWithProviders(<CelebrationHost />);
    await tapNotification(2);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capsule/[id]/open', params: { id: uuid(2) } });
  });

  it('chạm thông báo của chính hộp đang xem hiệu ứng: ra Chi tiết hộp đó, đúng một lần', async () => {
    await seed(1);
    await submitReflection(1, true);
    await tapNotification(1); // hộp 1 đã opened -> Chi tiết
    await advance(5000);
    expect(detailPushCount(1)).toBe(1);
  });
});

describe('E5, E12: tắt ứng dụng giữa hiệu ứng', () => {
  it('hộp đã opened trong DB; mở lại không phát lại hiệu ứng, không tự mở Chi tiết', async () => {
    await seed(1);
    const view = await submitReflection(1, true);
    expect(status(1)).toBe('opened');
    // Ứng dụng bị tắt: mọi thứ trong bộ nhớ mất.
    await view.unmount();
    resetCelebrationStore();
    jest.clearAllMocks();
    // Khởi động lại: Host mới, không còn yêu cầu nào.
    await renderWithProviders(<CelebrationHost />);
    expect(getActive()).toBeNull();
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
    await advance(5000);
    expect(router.push).not.toHaveBeenCalled();
    expect(status(1)).toBe('opened');
  });

  it('vào lại màn tự đánh giá của hộp đã opened: không ghi đè, không phát hiệu ứng, sang Chi tiết', async () => {
    await seed(1);
    const view = await submitReflection(1, true);
    await view.unmount();
    resetCelebrationStore();
    jest.clearAllMocks();
    await mount(() => useReflect(uuid(1)));
    await waitFor(() => expect(detailPushCount(1)).toBe(1));
    expect(getActive()).toBeNull();
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
  });
});
