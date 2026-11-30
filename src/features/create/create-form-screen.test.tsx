import { act, screen, userEvent } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { router } from 'expo-router';

import type { CapsuleType } from '@/domain/capsule';
import { renderWithProviders } from '../../../test/render';
import { CreateFormScreen } from './create-form-screen';
import { type DraftPhoto, createSession } from './create-session';
import type { PickPhotosResult } from './use-photo-picker';

const mockPrevent: { value: boolean; callback?: () => void } = { value: false };
const mockDisablePrevention = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  usePreventRemove: (prevent: boolean, callback: () => void) => {
    mockPrevent.value = prevent;
    mockPrevent.callback = callback;
    return mockDisablePrevention;
  },
  Redirect: () => null,
}));

const mockFindMissing = jest.fn<string[], [readonly unknown[]]>(() => []);
jest.mock('./photo-check', () => ({ findMissingPhotos: (p: readonly unknown[]) => mockFindMissing(p) }));

const mockPick = jest.fn<Promise<PickPhotosResult>, [number]>();
const mockOpenSettings = jest.fn();
jest.mock('./use-photo-picker', () => ({
  usePhotoPicker: () => ({ pick: (n: number) => mockPick(n), openSettings: mockOpenSettings }),
}));

jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
  DateTimePickerAndroid: { open: jest.fn() },
}));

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

const photo = (n: number): DraftPhoto => ({ id: `p${n}`, uri: `file:///tmp/p${n}.jpg`, width: 100, height: 100 });

function pickedResult(n: number, extra: Partial<Extract<PickPhotosResult, { status: 'picked' }>> = {}): PickPhotosResult {
  return { status: 'picked', photos: Array.from({ length: n }, (_, i) => photo(i + 1)), failed: 0, overLimit: 0, ...extra };
}

const preview = () => screen.getByRole('button', { name: 'Xem trước' });
const content = () => screen.getByTestId('field-content');

async function setup(type: CapsuleType | string | undefined = 'goal') {
  const user = userEvent.setup();
  await renderWithProviders(<CreateFormScreen type={type} />);
  return user;
}

beforeEach(() => {
  createSession.reset();
  jest.clearAllMocks();
  mockFindMissing.mockReturnValue([]);
  mockPrevent.value = false;
  mockPrevent.callback = undefined;
});

describe('Biểu mẫu tạo hộp (F4): hiển thị theo loại', () => {
  it('Mục tiêu: tiêu đề, chip loại, nội dung, ảnh, câu hỏi Có/Không, thời điểm mở "Chưa chọn", bộ đếm 0', async () => {
    await setup('goal');
    expect(screen.getByRole('header', { name: 'Tạo hộp Mục tiêu' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Mục tiêu')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Đổi loại hộp' })).toBeOnTheScreen();
    expect(content().props.placeholder).toBe('Viết cho chính bạn trong tương lai...');
    expect(screen.getByText('0/2000')).toBeOnTheScreen();
    expect(screen.getByText('Ảnh (không bắt buộc)')).toBeOnTheScreen();
    expect(screen.getByText('0/3')).toBeOnTheScreen();
    expect(screen.getByText('Câu hỏi cho chính bạn')).toBeOnTheScreen();
    expect(screen.getByText('Khi mở hộp, bạn sẽ trả lời Có hoặc Không.')).toBeOnTheScreen();
    expect(screen.getByTestId('field-question').props.placeholder).toBe('Bạn đã đạt được mục tiêu chưa?');
    expect(screen.getByText('0/200')).toBeOnTheScreen();
    expect(screen.getByText('Chưa chọn')).toBeOnTheScreen();
    expect(preview()).toBeEnabled();
  });

  it('Cảm xúc: gợi ý riêng và dòng Có/Không', async () => {
    await setup('emotion');
    expect(screen.getByTestId('field-question').props.placeholder).toBe('Bạn có cảm thấy tốt hơn không?');
    expect(screen.getByText('Khi mở hộp, bạn sẽ trả lời Có hoặc Không.')).toBeOnTheScreen();
  });

  it('Quyết định: dòng chấm điểm 1 đến 5 và gợi ý riêng', async () => {
    await setup('decision');
    expect(screen.getByText('Khi mở hộp, bạn sẽ chấm điểm từ 1 đến 5.')).toBeOnTheScreen();
    expect(screen.getByTestId('field-question').props.placeholder).toBe('Quyết định này đúng đến mức nào?');
  });

  it('Kỷ niệm: ẩn toàn bộ phần câu hỏi', async () => {
    await setup('memory');
    expect(screen.getByRole('header', { name: 'Tạo hộp Kỷ niệm' })).toBeOnTheScreen();
    expect(screen.queryByText('Câu hỏi cho chính bạn')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('field-question')).not.toBeOnTheScreen();
  });

  it.each([undefined, 'abc', ''])('tham số loại không hợp lệ (%p): báo lỗi, không hiện biểu mẫu', async (bad) => {
    await renderWithProviders(<CreateFormScreen type={bad} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Loại hộp không hợp lệ. Hãy quay lại và chọn lại.');
    expect(screen.queryByTestId('field-content')).not.toBeOnTheScreen();
  });

  it('tham số mảng lấy phần tử đầu', async () => {
    await renderWithProviders(<CreateFormScreen type={['memory', 'goal']} />);
    expect(screen.getByRole('header', { name: 'Tạo hộp Kỷ niệm' })).toBeOnTheScreen();
  });
});

describe('Biểu mẫu tạo hộp: nội dung và bộ đếm', () => {
  it('gõ thì bộ đếm cập nhật, biểu tượng cảm xúc tính 1 ký tự', async () => {
    const user = await setup('goal');
    await user.type(content(), 'Chào');
    expect(screen.getByText('4/2000')).toBeOnTheScreen();
    await user.type(content(), '👨‍👩‍👧‍👦');
    expect(screen.getByText('5/2000')).toBeOnTheScreen();
  });

  it('gõ vượt 2000 ký tự bị chặn, bộ đếm giữ 2000/2000', async () => {
    const user = await setup('goal');
    await act(async () => createSession.setContent('a'.repeat(2000)));
    await user.type(content(), 'b');
    expect(screen.getByText('2000/2000')).toBeOnTheScreen();
    expect(createSession.get().content).toHaveLength(2000);
  });

  it('dán vượt 2000 ký tự thì cắt còn 2000 và báo "Đã cắt bớt phần vượt quá 2000 ký tự"', async () => {
    const user = await setup('goal');
    await user.paste(content(), 'x'.repeat(2500));
    expect(screen.getByText('2000/2000')).toBeOnTheScreen();
    expect(screen.getByText('Đã cắt bớt phần vượt quá 2000 ký tự')).toBeOnTheScreen();
  });

  it('câu hỏi: dán vượt 200 ký tự thì cắt còn 200 và báo', async () => {
    const user = await setup('goal');
    await user.paste(screen.getByTestId('field-question'), 'q'.repeat(300));
    expect(screen.getByText('200/200')).toBeOnTheScreen();
    expect(screen.getByText('Đã cắt bớt phần vượt quá 200 ký tự')).toBeOnTheScreen();
  });
});

describe('Biểu mẫu tạo hộp: kiểm tra khi chạm "Xem trước"', () => {
  it('trống (Mục tiêu): hiện đủ 3 lỗi nguyên văn, không sang Xem trước', async () => {
    const user = await setup('goal');
    expect(screen.queryByText('Hãy viết gì đó cho tương lai')).not.toBeOnTheScreen();
    await user.press(preview());
    expect(screen.getByText('Hãy viết gì đó cho tương lai')).toBeOnTheScreen();
    expect(screen.getByText('Hãy đặt một câu hỏi cho bản thân trong tương lai')).toBeOnTheScreen();
    expect(screen.getByText('Hãy chọn thời điểm mở')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('Kỷ niệm trống: chỉ có lỗi nội dung và thời điểm mở', async () => {
    const user = await setup('memory');
    await user.press(preview());
    expect(screen.getByText('Hãy viết gì đó cho tương lai')).toBeOnTheScreen();
    expect(screen.getByText('Hãy chọn thời điểm mở')).toBeOnTheScreen();
    expect(screen.queryByText('Hãy đặt một câu hỏi cho bản thân trong tương lai')).not.toBeOnTheScreen();
  });

  it('chỉ có khoảng trắng vẫn tính là rỗng', async () => {
    const user = await setup('memory');
    await user.type(content(), '   ');
    await user.press(preview());
    expect(screen.getByText('Hãy viết gì đó cho tương lai')).toBeOnTheScreen();
  });

  it('sau lần chạm đầu, lỗi tự biến mất khi sửa đúng', async () => {
    const user = await setup('memory');
    await user.press(preview());
    await user.type(content(), 'Một kỷ niệm');
    expect(screen.queryByText('Hãy viết gì đó cho tương lai')).not.toBeOnTheScreen();
    expect(screen.getByText('Hãy chọn thời điểm mở')).toBeOnTheScreen();
  });

  it('thời điểm mở trong quá khứ (đặt thẳng vào phiên): lỗi "ít nhất 1 phút"', async () => {
    const user = await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.setUnlock(Date.now() - 1000);
    });
    await user.press(preview());
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
  });

  it('thời điểm mở quá 10 năm: lỗi "trong vòng 10 năm"', async () => {
    const user = await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.setUnlock(Date.now() + 11 * 365 * 86_400_000);
    });
    await user.press(preview());
    expect(screen.getByText('Chọn thời điểm trong vòng 10 năm')).toBeOnTheScreen();
  });

  it('hợp lệ: sang /create/preview', async () => {
    const user = await setup('goal');
    await act(async () => {
      createSession.setContent('Nội dung hợp lệ');
      createSession.setReflectionQuestion('Đạt chưa?');
      createSession.setUnlock(Date.now() + 86_400_000);
    });
    await user.press(preview());
    expect(router.push).toHaveBeenCalledWith('/create/preview');
  });
});

describe('Biểu mẫu tạo hộp: thời điểm mở qua tấm chọn', () => {
  it('mở tấm, chọn "1 tuần", "Xong": hàng hiện ngày giờ và "mở sau 7 ngày"', async () => {
    const user = await setup('memory');
    await user.press(screen.getByTestId('unlock-row'));
    expect(screen.getByRole('header', { name: 'Thời điểm mở' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Xong' })).toBeDisabled();
    await user.press(screen.getByRole('radio', { name: /^1 tuần, mở vào / }));
    expect(screen.getByRole('button', { name: 'Xong' })).toBeEnabled();
    await user.press(screen.getByRole('button', { name: 'Xong' }));
    expect(screen.getByText(/ngày \d{2}\/\d{2}\/\d{4} \(mở.sau.7.ngày\)/)).toBeOnTheScreen();
    expect(createSession.get().unlockPreset).toBe('week');
  });

  it('"Hủy" đóng tấm và giữ nguyên giá trị cũ', async () => {
    const user = await setup('memory');
    await act(async () => createSession.setUnlock(Date.now() + 86_400_000 * 3));
    const before = createSession.get().unlockAt;
    await user.press(screen.getByTestId('unlock-row'));
    await user.press(screen.getByRole('radio', { name: /^1 năm, mở vào / }));
    await user.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(createSession.get().unlockAt).toBe(before);
  });
});

describe('Biểu mẫu tạo hộp: ảnh', () => {
  it('thêm ảnh: gọi bộ chọn với số ảnh hiện có, hiện ảnh thu nhỏ và bộ đếm', async () => {
    mockPick.mockResolvedValueOnce(pickedResult(2));
    const user = await setup('memory');
    await user.press(screen.getByTestId('add-photo'));
    expect(mockPick).toHaveBeenCalledWith(0);
    expect(screen.getByText('2/3')).toBeOnTheScreen();
    expect(screen.getByRole('imagebutton', { name: 'Ảnh 1 trên 2, chạm để xem lớn' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Bỏ ảnh 2' })).toBeOnTheScreen();
  });

  it('bỏ ảnh bằng dấu x', async () => {
    const user = await setup('memory');
    await act(async () => createSession.addPhotos([photo(1), photo(2)]));
    await user.press(screen.getByRole('button', { name: 'Bỏ ảnh 1' }));
    expect(screen.getByText('1/3')).toBeOnTheScreen();
    expect(createSession.get().photos.map((p) => p.id)).toEqual(['p2']);
  });

  it('đủ 3 ảnh: nút thêm bị vô hiệu, hiện "Tối đa 3 ảnh", bỏ bớt thì bật lại', async () => {
    const user = await setup('memory');
    await act(async () => createSession.addPhotos([photo(1), photo(2), photo(3)]));
    const add = screen.getByRole('button', { name: 'Thêm ảnh, không khả dụng, đã đủ 3 ảnh' });
    expect(add).toBeDisabled();
    expect(screen.getByText('Tối đa 3 ảnh')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Bỏ ảnh 3' }));
    expect(screen.getByRole('button', { name: 'Thêm ảnh' })).toBeEnabled();
    expect(screen.queryByText('Tối đa 3 ảnh')).not.toBeOnTheScreen();
  });

  it('có ảnh lỗi: vẫn thêm ảnh hợp lệ và báo "Không thêm được một số ảnh"', async () => {
    mockPick.mockResolvedValueOnce(pickedResult(1, { failed: 1 }));
    const user = await setup('memory');
    await user.press(screen.getByTestId('add-photo'));
    expect(screen.getByText('1/3')).toBeOnTheScreen();
    expect(screen.getByText('Không thêm được một số ảnh')).toBeOnTheScreen();
  });

  it('chọn thừa số ảnh còn lại: báo "Tối đa 3 ảnh"', async () => {
    mockPick.mockResolvedValueOnce(pickedResult(3, { overLimit: 2 }));
    const user = await setup('memory');
    await user.press(screen.getByTestId('add-photo'));
    expect(screen.getByText('3/3')).toBeOnTheScreen();
    expect(screen.getAllByText('Tối đa 3 ảnh').length).toBeGreaterThan(0);
  });

  it('hủy bộ chọn: không đổi gì', async () => {
    mockPick.mockResolvedValueOnce({ status: 'canceled' });
    const user = await setup('memory');
    await user.press(screen.getByTestId('add-photo'));
    expect(screen.getByText('0/3')).toBeOnTheScreen();
  });

  it('từ chối quyền: hiện khối "Cần quyền truy cập ảnh để thêm ảnh" + "Mở Cài đặt", biểu mẫu vẫn dùng được', async () => {
    mockPick.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    const user = await setup('memory');
    await user.press(screen.getByTestId('add-photo'));
    expect(screen.getByText('Cần quyền truy cập ảnh để thêm ảnh')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Mở Cài đặt' }));
    expect(mockOpenSettings).toHaveBeenCalledTimes(1);
    await user.type(content(), 'vẫn gõ được');
    expect(screen.getByText('11/2000')).toBeOnTheScreen();
  });

  it('chạm ảnh thu nhỏ mở trình xem phóng to, nút Đóng đóng lại', async () => {
    const user = await setup('memory');
    await act(async () => createSession.addPhotos([photo(1), photo(2)]));
    await user.press(screen.getByRole('imagebutton', { name: 'Ảnh 2 trên 2, chạm để xem lớn' }));
    expect(screen.getByText('2 / 2')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByText('2 / 2')).not.toBeOnTheScreen();
  });
});

describe('Biểu mẫu tạo hộp: thoát và "Đổi"', () => {
  it('biểu mẫu trống: không chặn thoát', async () => {
    await setup('goal');
    expect(mockPrevent.value).toBe(false);
  });

  it('chỉ chọn loại hộp (chưa nhập gì) cũng không chặn thoát', async () => {
    await setup('goal');
    expect(createSession.get().type).toBe('goal');
    expect(mockPrevent.value).toBe(false);
  });

  it.each([
    ['văn bản', () => createSession.setContent('a')],
    ['ảnh', () => createSession.addPhotos([photo(1)])],
    ['câu hỏi', () => createSession.setReflectionQuestion('?')],
    ['thời điểm mở', () => createSession.setUnlock(Date.now() + 1e7)],
  ])('đã có %s: chặn thoát và hiện hộp thoại "Bỏ hộp đang soạn?"', async (_name, fill) => {
    await setup('goal');
    expect(screen.queryByText('Bỏ hộp đang soạn?')).not.toBeOnTheScreen();
    await act(async () => fill());
    expect(mockPrevent.value).toBe(true);
    await act(async () => mockPrevent.callback?.());
    expect(screen.getByText('Bỏ hộp đang soạn?')).toBeOnTheScreen();
    expect(screen.getByText('Nội dung bạn đã nhập sẽ bị mất.')).toBeOnTheScreen();
  });

  it('"Ở lại" đóng hộp thoại, dữ liệu còn nguyên', async () => {
    const user = await setup('goal');
    await act(async () => createSession.setContent('giữ lại'));
    await act(async () => mockPrevent.callback?.());
    await user.press(screen.getByRole('button', { name: 'Ở lại' }));
    expect(screen.queryByText('Bỏ hộp đang soạn?')).not.toBeOnTheScreen();
    expect(createSession.get().content).toBe('giữ lại');
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

  it('"Bỏ": xóa dữ liệu, gỡ chặn và về Màn hình Chính', async () => {
    const user = await setup('goal');
    await act(async () => createSession.setContent('sẽ mất'));
    await act(async () => mockPrevent.callback?.());
    await user.press(screen.getByRole('button', { name: 'Bỏ hộp đang soạn' }));
    expect(mockDisablePrevention).toHaveBeenCalled();
    expect(createSession.get().content).toBe('');
    expect(router.dismissTo).toHaveBeenCalledWith('/');
  });

  it('"Đổi": về chọn loại không hỏi, giữ dữ liệu', async () => {
    const user = await setup('goal');
    await act(async () => createSession.setContent('giữ khi đổi loại'));
    await user.press(screen.getByRole('button', { name: 'Đổi loại hộp' }));
    expect(mockDisablePrevention).toHaveBeenCalled();
    expect(router.back).toHaveBeenCalled();
    expect(createSession.get().content).toBe('giữ khi đổi loại');
    expect(screen.queryByText('Bỏ hộp đang soạn?')).not.toBeOnTheScreen();
  });

  it('nút quay lại gọi router.back (hộp thoại do chặn thoát xử lý)', async () => {
    const user = await setup('goal');
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('Biểu mẫu tạo hộp: kiểm tra lại khi dữ liệu đổi ngoài màn (E9, E12, ảnh mất)', () => {
  it('E9: Xem trước báo thời điểm mở đã qua: biểu mẫu hiện lỗi tại trường thời điểm mở', async () => {
    await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.setUnlock(Date.now() - 5000);
      createSession.flagUnlockExpired();
    });
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
  });

  it('E12: quay lại từ nền khi thời điểm mở đã thành quá khứ: hiện lỗi', async () => {
    let handler: ((s: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
      handler = h;
      return { remove: jest.fn() };
    }) as never);
    await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.setUnlock(Date.now() + 120_000);
    });
    expect(screen.queryByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).not.toBeOnTheScreen();
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 600_000);
    await act(async () => handler?.('active'));
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it('ảnh tạm không còn tồn tại: bấm "Xem trước" không sang Xem trước, báo "hãy bỏ ảnh đó"', async () => {
    const user = await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.addPhotos([photo(1)]);
      createSession.setUnlock(Date.now() + 86_400_000);
    });
    mockFindMissing.mockReturnValue(['p1']);
    await user.press(preview());
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText('Có ảnh không còn tồn tại, hãy bỏ ảnh đó')).toBeOnTheScreen();
    expect(createSession.get().missingPhotoIds).toEqual(['p1']);
  });

  it('bỏ ảnh đã đánh dấu mất thì hết đánh dấu và sang được Xem trước', async () => {
    const user = await setup('memory');
    await act(async () => {
      createSession.setContent('x');
      createSession.addPhotos([photo(1)]);
      createSession.setUnlock(Date.now() + 86_400_000);
      createSession.flagMissingPhotos(['p1']);
    });
    await user.press(screen.getByRole('button', { name: 'Bỏ ảnh 1' }));
    expect(createSession.get().missingPhotoIds).toEqual([]);
    await user.press(preview());
    expect(router.push).toHaveBeenCalledWith('/create/preview');
  });

  it('E10: Kỷ niệm có câu hỏi giữ tạm: không chặn thoát, ẩn ô câu hỏi', async () => {
    createSession.setType('memory');
    createSession.setReflectionQuestion('Câu hỏi cũ');
    await setup('memory');
    expect(mockPrevent.value).toBe(false);
    expect(screen.queryByTestId('field-question')).not.toBeOnTheScreen();
  });

  it('E10: đổi từ Kỷ niệm sang loại có câu hỏi: ô câu hỏi hiện lại với nội dung giữ tạm, bắt buộc', async () => {
    createSession.setType('memory');
    createSession.setReflectionQuestion('');
    createSession.setContent('x');
    createSession.setUnlock(Date.now() + 86_400_000);
    const user = await setup('goal');
    await user.press(preview());
    expect(screen.getByText('Hãy đặt một câu hỏi cho bản thân trong tương lai')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });
});
