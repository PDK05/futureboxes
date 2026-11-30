import { screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { renderWithProviders } from '../../../test/render';
import { CreateFormPlaceholder } from './create-form-placeholder';
import { SelectTypeScreen } from './select-type-screen';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const LABELS = ['Cảm xúc', 'Mục tiêu', 'Kỷ niệm', 'Quyết định'] as const;
const radio = (name: string) => screen.getByRole('radio', { name: new RegExp(`^${name}\\.`) });
const next = () => screen.getByRole('button', { name: 'Tiếp tục' });

beforeEach(() => {
  jest.mocked(router.push).mockClear();
  jest.mocked(router.back).mockClear();
  jest.mocked(Haptics.selectionAsync).mockClear();
});

describe('SelectTypeScreen (F3)', () => {
  it('AC 3.1/3.2: hiện tiêu đề, dòng phụ và đủ 4 loại với mô tả nguyên văn', async () => {
    await renderWithProviders(<SelectTypeScreen />);
    expect(screen.getByRole('header', { name: 'Chọn loại hộp' })).toBeOnTheScreen();
    expect(screen.getByText('Hộp này dành cho điều gì?')).toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    for (const label of LABELS) expect(screen.getByText(label)).toBeOnTheScreen();
    expect(screen.getByText('Ghi lại cảm xúc, suy nghĩ hiện tại')).toBeOnTheScreen();
    expect(screen.getByText('Đặt mục tiêu và theo dõi kết quả')).toBeOnTheScreen();
    expect(screen.getByText('Lưu giữ khoảnh khắc đáng nhớ')).toBeOnTheScreen();
    expect(screen.getByText('Ghi nhận quyết định quan trọng để đánh giá sau')).toBeOnTheScreen();
    expect(screen.getAllByText('Tự đánh giá: Có / Không')).toHaveLength(2);
    expect(screen.getByText('Không có câu hỏi tự đánh giá')).toBeOnTheScreen();
    expect(screen.getByText('Tự đánh giá: chấm điểm 1–5')).toBeOnTheScreen();
  });

  it('AC 3.5: không chọn sẵn; "Tiếp tục" bị vô hiệu, có gợi ý, chạm không điều hướng', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    for (const r of screen.getAllByRole('radio')) expect(r).not.toBeSelected();
    expect(next()).toBeDisabled();
        expect(next().props.accessibilityHint).toBe('Hãy chọn một loại hộp');
    await user.press(next());
    expect(router.push).not.toHaveBeenCalled();
  });

  it('AC 3.3: chạm một loại thì chọn, bật "Tiếp tục"; chạm loại khác thì chuyển; chạm lại giữ nguyên', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);

    await user.press(radio('Mục tiêu'));
    expect(radio('Mục tiêu')).toBeSelected();
    expect(next()).toBeEnabled();
    expect(next().props.accessibilityHint).toBeUndefined();

    await user.press(radio('Kỷ niệm'));
    expect(radio('Kỷ niệm')).toBeSelected();
    expect(radio('Mục tiêu')).not.toBeSelected();
    expect(screen.getAllByRole('radio', { selected: true })).toHaveLength(1);

    await user.press(radio('Kỷ niệm'));
    expect(radio('Kỷ niệm')).toBeSelected();
    expect(next()).toBeEnabled();
  });

  it('rung nhẹ khi chọn loại mới, không rung khi chạm lại loại đang chọn', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    await user.press(radio('Cảm xúc'));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    await user.press(radio('Cảm xúc'));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    await user.press(radio('Quyết định'));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(2);
  });

  it('AC 3.4: "Tiếp tục" sang F4 kèm đúng tham số loại', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    await user.press(radio('Quyết định'));
    await user.press(next());
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/create/form', params: { type: 'decision' } });
  });

  it('E3: chạm nhanh "Tiếp tục" chỉ điều hướng một lần', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    await user.press(radio('Mục tiêu'));
    await user.press(next());
    await user.press(next());
    await user.press(next());
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('trợ năng: nhóm radio, nhãn đủ câu kèm trạng thái Chưa chọn / Đã chọn', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    let node = screen.getAllByRole('radio')[0].parent;
    while (node && node.props.accessibilityRole !== 'radiogroup') node = node.parent;
    expect(node).not.toBeNull();
    expect(
      screen.getByLabelText('Cảm xúc. Ghi lại cảm xúc, suy nghĩ hiện tại. Tự đánh giá: Có hoặc Không. Chưa chọn'),
    ).toBeOnTheScreen();
    await user.press(radio('Cảm xúc'));
    expect(
      screen.getByLabelText('Cảm xúc. Ghi lại cảm xúc, suy nghĩ hiện tại. Tự đánh giá: Có hoặc Không. Đã chọn'),
    ).toBeOnTheScreen();
  });

  it('nút Đóng (x) về màn hình trước mà không điều hướng tiếp', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<SelectTypeScreen />);
    await user.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('E2: quay lại từ F4 vẫn giữ loại đã chọn (màn hình không bị gỡ khỏi ngăn xếp)', async () => {
    const user = userEvent.setup();
    const view = await renderWithProviders(<SelectTypeScreen />);
    await user.press(radio('Mục tiêu'));
    await user.press(next());
    // Điều hướng sang F4 không gỡ màn hình này; vẽ lại giả lập việc quay về.
    await view.rerender(<SelectTypeScreen />);
    expect(radio('Mục tiêu')).toBeSelected();
    expect(next()).toBeEnabled();
  });
});

describe('CreateFormPlaceholder (F4 giữ chỗ)', () => {
  it('hiện loại đã nhận', async () => {
    await renderWithProviders(<CreateFormPlaceholder type="goal" />);
    expect(screen.getByText('Tạo hộp Mục tiêu')).toBeOnTheScreen();
  });

  it.each([undefined, 'abc', '', ['goal', 'memory'][1] + 'x'])('tham số loại không hợp lệ (%p): báo lỗi, không hiện loại', async (bad) => {
    await renderWithProviders(<CreateFormPlaceholder type={bad} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Loại hộp không hợp lệ. Hãy quay lại và chọn lại.');
    expect(screen.queryByText(/^Tạo hộp /)).not.toBeOnTheScreen();
  });

  it('tham số mảng lấy phần tử đầu', async () => {
    await renderWithProviders(<CreateFormPlaceholder type={['memory', 'goal']} />);
    expect(screen.getByText('Tạo hộp Kỷ niệm')).toBeOnTheScreen();
  });
});
