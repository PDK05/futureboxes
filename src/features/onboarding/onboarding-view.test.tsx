import { BackHandler } from 'react-native';
import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { OnboardingView } from './onboarding-view';
import { pageIndexFromOffset } from './page-index';

let mockReduce = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => mockReduce };
});

const TITLES = [
  'Hộp thời gian là gì?',
  'Bốn loại hộp thời gian',
  'Khóa, đếm ngược và nhận thông báo',
  'Dữ liệu chỉ lưu trên máy',
];

beforeEach(() => {
  mockReduce = false;
});

async function setup() {
  const user = userEvent.setup();
  const onFinish = jest.fn();
  const onSkip = jest.fn();
  await renderWithProviders(<OnboardingView onFinish={onFinish} onSkip={onSkip} />);
  return { user, onFinish, onSkip };
}

describe('pageIndexFromOffset', () => {
  it('làm tròn tới trang gần nhất và kẹp trong khoảng', () => {
    expect(pageIndexFromOffset(0, 400, 4)).toBe(0);
    expect(pageIndexFromOffset(190, 400, 4)).toBe(0);
    expect(pageIndexFromOffset(210, 400, 4)).toBe(1);
    expect(pageIndexFromOffset(1200, 400, 4)).toBe(3);
    expect(pageIndexFromOffset(5000, 400, 4)).toBe(3);
    expect(pageIndexFromOffset(-30, 400, 4)).toBe(0);
    expect(pageIndexFromOffset(100, 0, 4)).toBe(0);
  });
});

describe('OnboardingView', () => {
  it('trang 1: tiêu đề, mô tả, "Bỏ qua" và "Tiếp"; chưa có "Bắt đầu"', async () => {
    await setup();
    expect(screen.getByText(TITLES[0])).toBeOnTheScreen();
    expect(
      screen.getByText('Viết một lời nhắn cho chính bạn trong tương lai. Hộp được khóa lại và chỉ mở khi đến đúng ngày bạn chọn.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tiếp' })).toBeOnTheScreen();
    expect(screen.queryByText('Bắt đầu')).not.toBeOnTheScreen();
  });

  it('nhãn trợ năng của trang: "Trang 1 trên 4: ..."', async () => {
    await setup();
    expect(screen.getByLabelText('Trang 1 trên 4: Hộp thời gian là gì?')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Hình một chiếc hộp đóng, bên cạnh có lịch và đồng hồ' })).toBeOnTheScreen();
  });

  it('chạm "Tiếp" đi lần lượt qua 4 trang; trang cuối đổi thành "Bắt đầu"', async () => {
    const { user } = await setup();
    for (let i = 1; i < 4; i++) {
      await user.press(screen.getByRole('button', { name: 'Tiếp' }));
      expect(screen.getByText(TITLES[i])).toBeOnTheScreen();
    }
    expect(screen.getByLabelText('Trang 4 trên 4: Dữ liệu chỉ lưu trên máy')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tiếp' })).not.toBeOnTheScreen();
  });

  it('trang cuối nêu rõ cảnh báo mất dữ liệu khi gỡ ứng dụng', async () => {
    const { user } = await setup();
    for (let i = 0; i < 3; i++) await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    expect(screen.getByText(/Nếu bạn gỡ ứng dụng, toàn bộ hộp thời gian sẽ mất\./)).toBeOnTheScreen();
  });

  it('trang 2 hiện đủ bốn loại hộp (tên đi cùng biểu tượng)', async () => {
    const { user } = await setup();
    await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    for (const name of ['Cảm xúc', 'Mục tiêu', 'Kỷ niệm', 'Quyết định']) {
      expect(screen.getByText(name)).toBeOnTheScreen();
    }
  });

  it('"Bắt đầu" ở trang cuối gọi onFinish một lần, không gọi onSkip', async () => {
    const { user, onFinish, onSkip } = await setup();
    for (let i = 0; i < 3; i++) await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    await user.press(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it('"Bỏ qua" có ở mọi trang và gọi onSkip (AC 13.3)', async () => {
    const { user, onSkip, onFinish } = await setup();
    await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    await user.press(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('đang xử lý (callback chưa xong): vô hiệu nút, chạm lại không gọi thêm; xong thì mở lại', async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const onSkip = jest.fn(() => new Promise<void>((r) => (resolve = r)));
    await renderWithProviders(<OnboardingView onFinish={jest.fn()} onSkip={onSkip} />);
    await user.press(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tiếp' })).toBeDisabled();
    await act(async () => resolve());
    expect(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' })).toBeEnabled();
  });

  it('callback ném lỗi đồng bộ: không treo nút', async () => {
    const user = userEvent.setup();
    const onSkip = jest.fn(() => {
      throw new Error('lỗi');
    });
    await renderWithProviders(<OnboardingView onFinish={jest.fn()} onSkip={onSkip} />);
    await user.press(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' }));
    expect(screen.getByRole('button', { name: 'Bỏ qua phần giới thiệu' })).toBeEnabled();
  });

  it('vuốt (kết thúc cuộn) sang trang khác cập nhật trang hiện tại', async () => {
    await setup();
    const scroller = screen.getByTestId('onboarding-pager');
    // Độ rộng trang = độ rộng cửa sổ giả lập của Jest (750).
    await act(async () => {
      fireEvent(scroller, 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: 750 * 2, y: 0 } } });
    });
    expect(screen.getByLabelText('Trang 3 trên 4: Khóa, đếm ngược và nhận thông báo')).toBeOnTheScreen();
  });

  it('chỉ trang hiện tại nằm trong cây trợ năng (các trang khác ẩn)', async () => {
    await setup();
    expect(screen.queryByText(TITLES[1])).not.toBeOnTheScreen();
    expect(screen.getByText(TITLES[1], { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('phím quay lại Android: trang 2 về trang 1; trang 1 để hệ thống xử lý', async () => {
    const handlers: (() => boolean)[] = [];
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler as () => boolean);
      return { remove: jest.fn() };
    });
    const { user } = await setup();
    const press = () => handlers[handlers.length - 1]();

    expect(press()).toBe(false);
    await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    expect(screen.getByText(TITLES[1])).toBeOnTheScreen();
    let handled = false;
    await act(async () => {
      handled = press();
    });
    expect(handled).toBe(true);
    expect(screen.getByText(TITLES[0])).toBeOnTheScreen();
    spy.mockRestore();
  });

  it('giảm chuyển động: vẫn đủ nội dung và điều hướng được', async () => {
    mockReduce = true;
    const { user, onFinish } = await setup();
    for (let i = 0; i < 3; i++) await user.press(screen.getByRole('button', { name: 'Tiếp' }));
    expect(screen.getByText(TITLES[3])).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
