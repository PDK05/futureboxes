import { act, screen, userEvent } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { router } from 'expo-router';

import { formatUnlockDateTime } from '@/domain/format-date';
import { renderWithProviders } from '../../../test/render';
import { createSession } from './create-session';
import { PreviewScreen } from './preview-screen';

const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  Redirect: (props: { href: string }) => {
    mockRedirect(props.href);
    return null;
  },
}));

const mockFindMissing = jest.fn<string[], [readonly unknown[]]>(() => []);
jest.mock('./photo-check', () => ({ findMissingPhotos: (p: readonly unknown[]) => mockFindMissing(p) }));

const mockLock = jest.fn();
jest.mock('./use-confirm-lock', () => ({ useConfirmLock: () => mockLock }));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual('react-native');
  const gesture = () => ({});
  return {
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    GestureHandlerRootView: View,
    usePanGesture: gesture,
    usePinchGesture: gesture,
    useTapGesture: gesture,
    useSimultaneousGestures: gesture,
  };
});

const DAY = 86_400_000;
const photos = [1, 2, 3].map((n) => ({ id: `p${n}`, uri: `file:///p${n}.jpg`, width: 10, height: 10 }));

function fill(type: 'goal' | 'memory' | 'decision', withPhotos = true) {
  createSession.reset();
  createSession.setType(type);
  createSession.setContent('Gửi bạn của một năm sau.\nHy vọng bạn đã chạy được 10 km.');
  createSession.setReflectionQuestion(type === 'memory' ? '' : '  Bạn đã đạt được mục tiêu chưa?  ');
  createSession.setUnlock(Date.now() + 365 * DAY + 3 * 3_600_000, 'year');
  if (withPhotos) createSession.addPhotos(photos);
}

async function render() {
  const user = userEvent.setup();
  await renderWithProviders(<PreviewScreen />);
  return user;
}

beforeEach(() => {
  createSession.reset();
  jest.clearAllMocks();
  mockFindMissing.mockReturnValue([]);
});

describe('Xem trước (F4)', () => {
  it('Mục tiêu đủ nội dung: loại, thời điểm mở, văn bản giữ xuống dòng, 3 ảnh, câu hỏi, lời nhắc, 2 nút', async () => {
    fill('goal');
    const when = formatUnlockDateTime(createSession.get().unlockAt as number);
    await render();
    expect(screen.getByRole('header', { name: 'Xem trước' })).toBeOnTheScreen();
    expect(screen.getByText('Hộp Mục tiêu')).toBeOnTheScreen();
    expect(screen.getByText(`Mở vào ${when}`)).toBeOnTheScreen();
    expect(screen.getByText(/^\(mở sau 36[56] ngày\)$/)).toBeOnTheScreen();
    expect(screen.getByTestId('preview-content')).toHaveTextContent('Gửi bạn của một năm sau.\nHy vọng bạn đã chạy được 10 km.');
    expect(screen.getByText('Nội dung')).toBeOnTheScreen();
    expect(screen.getByText('Ảnh')).toBeOnTheScreen();
    expect(screen.getAllByRole('imagebutton')).toHaveLength(3);
    expect(screen.getByText('Câu hỏi cho chính bạn')).toBeOnTheScreen();
    expect(screen.getByTestId('preview-question')).toHaveTextContent('Bạn đã đạt được mục tiêu chưa?');
    expect(screen.getByText('Khi mở hộp: Có / Không')).toBeOnTheScreen();
    expect(screen.getByText(`Sau khi khóa, bạn không thể xem, sửa hay xóa cho đến ${when}`)).toBeOnTheScreen();
    expect(screen.getByTestId('preview-reminder')).toHaveProp('accessibilityRole', 'alert');
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Khóa hộp. Sẽ hiện hộp thoại xác nhận' })).toBeOnTheScreen();
  });

  it('nhãn khối viết thường (không viết hoa toàn bộ như ảnh Stitch)', async () => {
    fill('goal');
    await render();
    expect(screen.queryByText('NỘI DUNG')).not.toBeOnTheScreen();
    expect(screen.getByText('Nội dung')).toBeOnTheScreen();
  });

  it('Quyết định: dòng kiểu trả lời là chấm điểm 1–5', async () => {
    fill('decision', false);
    await render();
    expect(screen.getByText('Khi mở hộp: chấm điểm 1–5')).toBeOnTheScreen();
  });

  it('Kỷ niệm không ảnh: ẩn khối ảnh và khối câu hỏi', async () => {
    fill('memory', false);
    await render();
    expect(screen.getByText('Hộp Kỷ niệm')).toBeOnTheScreen();
    expect(screen.queryByText('Ảnh')).not.toBeOnTheScreen();
    expect(screen.queryByText('Câu hỏi cho chính bạn')).not.toBeOnTheScreen();
    expect(screen.getByTestId('preview-reminder')).toBeOnTheScreen();
  });

  it('văn bản dài 2000 ký tự vẫn hiện đủ, nút ở đáy vẫn có', async () => {
    fill('memory', false);
    createSession.setContent('z'.repeat(2000));
    await render();
    expect(screen.getByTestId('preview-content').props.children).toHaveLength(2000);
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeOnTheScreen();
  });

  it('"Sửa" và nút quay lại về biểu mẫu, dữ liệu nguyên vẹn', async () => {
    fill('goal');
    const before = createSession.get();
    const user = await render();
    await user.press(screen.getByRole('button', { name: 'Sửa' }));
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(router.back).toHaveBeenCalledTimes(2);
    expect(createSession.get()).toBe(before);
  });

  it('"Khóa hộp" mở hộp thoại xác nhận có ngày giờ; "Hủy" đóng và không khóa', async () => {
    fill('goal');
    const when = formatUnlockDateTime(createSession.get().unlockAt as number);
    const user = await render();
    expect(screen.queryByText('Khóa hộp này?')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /^Khóa hộp\./ }));
    expect(screen.getByText('Khóa hộp này?')).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(`Bạn sẽ không thể xem, sửa hay xóa hộp cho đến ${when}\\.`))).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByText('Khóa hộp này?')).not.toBeOnTheScreen();
    expect(mockLock).not.toHaveBeenCalled();
  });

  it('chạm nhanh nhiều lần "Khóa hộp": chỉ một hộp thoại', async () => {
    fill('goal');
    const user = await render();
    const lock = screen.getByRole('button', { name: /^Khóa hộp\./ });
    await user.press(lock);
    await user.press(lock);
    expect(screen.getAllByText('Khóa hộp này?')).toHaveLength(1);
  });

  it('"Khóa" gọi onConfirmLock (chưa nối) với dữ liệu đã chuẩn hóa', async () => {
    fill('goal');
    const user = await render();
    await user.press(screen.getByRole('button', { name: /^Khóa hộp\./ }));
    await user.press(screen.getByRole('button', { name: 'Khóa hộp, không thể hoàn tác' }));
    expect(mockLock).toHaveBeenCalledTimes(1);
    expect(mockLock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'goal',
        reflectionQuestion: 'Bạn đã đạt được mục tiêu chưa?',
        unlockAt: createSession.get().unlockAt,
      }),
    );
    expect(mockLock.mock.calls[0][0].photos).toHaveLength(3);
    expect(screen.queryByText('Khóa hộp này?')).not.toBeOnTheScreen();
  });

  it('Kỷ niệm: bỏ qua câu hỏi giữ tạm (E10) khi khóa', async () => {
    fill('memory', false);
    createSession.setReflectionQuestion('câu hỏi cũ từ loại khác');
    const user = await render();
    await user.press(screen.getByRole('button', { name: /^Khóa hộp\./ }));
    await user.press(screen.getByRole('button', { name: 'Khóa hộp, không thể hoàn tác' }));
    expect(mockLock.mock.calls[0][0].reflectionQuestion).toBeNull();
  });

  it('chạm ảnh mở trình xem phóng to không có nút xóa', async () => {
    fill('goal');
    const user = await render();
    await user.press(screen.getAllByRole('imagebutton')[1]);
    expect(screen.getByText('2 / 3')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Bỏ ảnh/ })).not.toBeOnTheScreen();
    await act(async () => {});
  });

  it('mất dữ liệu phiên (vd. ứng dụng bị tắt): quay về chọn loại, không hiện nội dung', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/create/type');
    expect(screen.queryByText('Xem trước')).not.toBeOnTheScreen();
  });

  it('E9: ở Xem trước quá lâu, thời điểm mở thành quá khứ: bấm "Khóa" không khóa, về biểu mẫu và đánh dấu lỗi', async () => {
    fill('goal');
    const user = await render();
    await user.press(screen.getByRole('button', { name: /^Khóa hộp\./ }));
    jest.spyOn(Date, 'now').mockReturnValue(createSession.get().unlockAt! + 1000);
    await user.press(screen.getByRole('button', { name: 'Khóa hộp, không thể hoàn tác' }));
    expect(mockLock).not.toHaveBeenCalled();
    expect(router.back).toHaveBeenCalled();
    expect(createSession.get().unlockExpired).toBe(true);
    expect(screen.queryByText('Khóa hộp này?')).not.toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it('quay lại từ nền khi thời điểm mở đã thành quá khứ: về biểu mẫu', async () => {
    fill('goal');
    let handler: ((s: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
      handler = h;
      return { remove: jest.fn() };
    }) as never);
    await render();
    jest.spyOn(Date, 'now').mockReturnValue(createSession.get().unlockAt! + 1000);
    await act(async () => handler?.('active'));
    expect(router.back).toHaveBeenCalled();
    expect(createSession.get().unlockExpired).toBe(true);
    jest.restoreAllMocks();
  });

  it('ảnh tạm không còn tồn tại: bấm "Khóa" về biểu mẫu, ảnh được đánh dấu, không khóa', async () => {
    fill('goal');
    mockFindMissing.mockReturnValue(['p2']);
    const user = await render();
    await user.press(screen.getByRole('button', { name: /^Khóa hộp\./ }));
    await user.press(screen.getByRole('button', { name: 'Khóa hộp, không thể hoàn tác' }));
    expect(mockLock).not.toHaveBeenCalled();
    expect(router.back).toHaveBeenCalled();
    expect(createSession.get().missingPhotoIds).toEqual(['p2']);
  });
  describe('lỗi khi khóa (F5)', () => {
    it('lỗi ghi hộp: hiện biểu ngữ "Không lưu được hộp, hãy thử lại", dữ liệu soạn vẫn còn', async () => {
      fill('goal');
      createSession.flagLockError('save');
      await render();
      expect(screen.getByText('Không lưu được hộp, hãy thử lại')).toBeOnTheScreen();
      expect(screen.getByTestId('preview-content')).toHaveTextContent(/Gửi bạn của một năm sau/);
    });

    it('lỗi ảnh: hiện câu về bộ nhớ đầy; "Thử lại" khóa lại ngay (không hỏi lại) và xóa lỗi', async () => {
      fill('goal');
      createSession.flagLockError('photo');
      const user = await render();
      expect(screen.getByText('Không lưu được ảnh, có thể bộ nhớ đầy. Thử lại hoặc bỏ bớt ảnh')).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Thử lại' }));
      expect(mockLock).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Khóa hộp này?')).not.toBeOnTheScreen();
    });

    it('không có lỗi thì không có biểu ngữ; "Sửa" xóa lỗi', async () => {
      fill('goal');
      const user = await render();
      expect(screen.queryByTestId('preview-lock-error')).not.toBeOnTheScreen();
      createSession.flagLockError('save');
      await user.press(screen.getByRole('button', { name: 'Sửa' }));
      expect(createSession.get().lockError).toBeNull();
    });
  });
});
