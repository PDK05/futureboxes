import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { haptic } from '@/lib/haptics';
import { ReflectionView } from './reflection-view';

jest.mock('@/lib/haptics', () => ({
  haptic: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), heavy: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

const NOW = new Date(2027, 10, 29, 9, 0, 0).getTime();

async function setup(over: Partial<React.ComponentProps<typeof ReflectionView>> = {}) {
  const props = {
    type: 'goal' as const,
    question: 'Bạn đã đạt được mục tiêu chưa?',
    onSubmit: jest.fn(),
    onBack: jest.fn(),
    ...over,
  };
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  await renderWithProviders(<ReflectionView {...props} />);
  return { props, user };
}

const done = () => screen.getByRole('button', { name: 'Hoàn tất' });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});
afterEach(() => jest.useRealTimers());

describe('ReflectionView: Có/Không (Cảm xúc, Mục tiêu)', () => {
  it('hiện nhãn, câu hỏi nguyên văn và hai nút, chưa chọn nên "Hoàn tất" bị vô hiệu (AC 9.1, 9.2, 9.4)', async () => {
    await setup();
    expect(screen.getByText('Câu hỏi bạn đã đặt')).toBeOnTheScreen();
    expect(screen.getByTestId('reflect-question')).toHaveTextContent('Bạn đã đạt được mục tiêu chưa?');
    expect(screen.getByRole('radio', { name: 'Có, chưa chọn' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Không, chưa chọn' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Bạn đã đạt được mục tiêu chưa?')).toBeOnTheScreen();
    expect(done()).toBeDisabled();
  });

  it('chạm "Hoàn tất" khi chưa chọn không gọi onSubmit (E1)', async () => {
    const { props, user } = await setup();
    await user.press(done());
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('chọn "Có" thì đánh dấu đã chọn, bật "Hoàn tất" và rung chọn', async () => {
    const { user } = await setup();
    await user.press(screen.getByRole('radio', { name: 'Có, chưa chọn' }));
    expect(screen.getByRole('radio', { name: 'Có, đã chọn' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Không, chưa chọn' })).not.toBeChecked();
    expect(done()).toBeEnabled();
    expect(haptic.selection).toHaveBeenCalledTimes(1);
  });

  it('đổi lựa chọn nhiều lần, chỉ lựa chọn cuối được gửi (E2)', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByRole('radio', { name: 'Có, chưa chọn' }));
    await user.press(screen.getByRole('radio', { name: 'Không, chưa chọn' }));
    expect(screen.getByRole('radio', { name: 'Không, đã chọn' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Có, chưa chọn' })).not.toBeChecked();
    await user.press(done());
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).toHaveBeenCalledWith(false);
    expect(haptic.medium).toHaveBeenCalledTimes(1);
  });

  it('chạm "Hoàn tất" hai lần thật nhanh chỉ gửi một lần (E7)', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByRole('radio', { name: 'Có, chưa chọn' }));
    await user.press(done());
    await user.press(done());
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).toHaveBeenCalledWith(true);
  });

  it('câu hỏi rỗng thì hiện câu mặc định (E10)', async () => {
    await setup({ question: '' });
    expect(screen.getByTestId('reflect-question')).toHaveTextContent('Kết quả có như bạn mong đợi không?');
  });

  it('nút quay lại gọi onBack mà không gửi gì (E3)', async () => {
    const { props, user } = await setup();
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
});

describe('ReflectionView: thang điểm (Quyết định)', () => {
  const rating = { type: 'decision' as const, question: 'Quyết định này đúng đến mức nào?' };

  it('hiện 5 mức có nhãn "n trên 5", số 1-5, hai đầu "Thấp nhất"/"Cao nhất" (AC 9.3)', async () => {
    await setup(rating);
    expect(screen.getByLabelText('Chấm điểm từ 1 đến 5')).toBeOnTheScreen();
    for (let n = 1; n <= 5; n += 1) {
      expect(screen.getByRole('radio', { name: `${n} trên 5` })).toBeOnTheScreen();
      expect(screen.getByText(String(n))).toBeOnTheScreen();
    }
    expect(screen.getByText('Thấp nhất')).toBeOnTheScreen();
    expect(screen.getByText('Cao nhất')).toBeOnTheScreen();
    expect(done()).toBeDisabled();
    expect(screen.queryByText('Có')).toBeNull();
  });

  it('chọn 4 thì chỉ mức 4 được đánh dấu đã chọn và gửi đúng điểm 4', async () => {
    const { props, user } = await setup(rating);
    await user.press(screen.getByRole('radio', { name: '4 trên 5' }));
    expect(screen.getByRole('radio', { name: '4 trên 5' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '5 trên 5' })).not.toBeChecked();
    expect(haptic.light).toHaveBeenCalledTimes(1);
    await user.press(done());
    expect(props.onSubmit).toHaveBeenCalledWith(4);
  });

  it('đổi từ 5 xuống 2 thì gửi điểm cuối cùng', async () => {
    const { props, user } = await setup(rating);
    await user.press(screen.getByRole('radio', { name: '5 trên 5' }));
    expect(haptic.medium).toHaveBeenCalledTimes(1);
    await user.press(screen.getByRole('radio', { name: '2 trên 5' }));
    expect(haptic.selection).toHaveBeenCalledTimes(1);
    await user.press(done());
    expect(props.onSubmit).toHaveBeenCalledWith(2);
  });

  it('câu hỏi rỗng thì dùng câu mặc định của Quyết định', async () => {
    await setup({ ...rating, question: null });
    expect(screen.getByTestId('reflect-question')).toHaveTextContent('Quyết định này đúng đến mức nào?');
  });
});

describe('ReflectionView: trạng thái lưu', () => {
  it('đang lưu: "Hoàn tất" có vòng quay, khóa lựa chọn và nút quay lại', async () => {
    const { props, user } = await setup({ initialAnswer: true, submitState: 'saving' });
    expect(done()).toBeDisabled();
    expect(done()).toBeBusy();
    await user.press(screen.getByRole('radio', { name: 'Không, chưa chọn' }));
    expect(screen.getByRole('radio', { name: 'Có, đã chọn' })).toBeChecked();
    await user.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(props.onBack).not.toHaveBeenCalled();
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('lỗi lưu: hiện biểu ngữ, giữ lựa chọn, "Thử lại" gửi lại đúng câu trả lời (E6)', async () => {
    const { props, user } = await setup({ initialAnswer: 3, type: 'decision', submitState: 'error' });
    expect(screen.getByText('Không lưu được câu trả lời')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '3 trên 5' })).toBeChecked();
    expect(done()).toBeEnabled();
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).toHaveBeenCalledWith(3);
  });

  it('không có lỗi thì không hiện biểu ngữ', async () => {
    await setup();
    expect(screen.queryByTestId('reflect-save-error')).toBeNull();
  });
});
