import { act, screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { UnlockTimeSheet } from './unlock-time-sheet';

type PickerProps = { value: Date; minimumDate: Date; maximumDate: Date; onValueChange: (e: unknown, d: Date) => void };
const mockPicker: { props?: PickerProps } = {};
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: (props: PickerProps) => {
    mockPicker.props = props;
    return null;
  },
  DateTimePickerAndroid: { open: jest.fn() },
}));

const DAY = 86_400_000;
const onCancel = jest.fn();
const onDone = jest.fn();

async function open(unlockAt: number | null = null, preset: 'week' | 'month' | 'year' | null = null) {
  const user = userEvent.setup();
  await renderWithProviders(<UnlockTimeSheet visible unlockAt={unlockAt} preset={preset} onCancel={onCancel} onDone={onDone} />);
  return user;
}
const done = () => screen.getByRole('button', { name: 'Xong' });

beforeEach(() => {
  jest.clearAllMocks();
  mockPicker.props = undefined;
});

describe('UnlockTimeSheet (tấm chọn thời điểm mở)', () => {
  it('chưa có giá trị: 3 chip nhanh + "Tùy chỉnh ngày giờ", chưa chọn nút nào, "Xong" vô hiệu, không có dòng tóm tắt', async () => {
    await open();
    for (const label of [/^1 tuần, mở vào/, /^1 tháng, mở vào/, /^1 năm, mở vào/]) {
      expect(screen.getByRole('radio', { name: label })).not.toBeChecked();
    }
    expect(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' })).not.toBeChecked();
    expect(done()).toBeDisabled();
    expect(screen.queryByText(/^Mở vào/)).not.toBeOnTheScreen();
  });

  it.each([
    ['1 tuần', /^1 tuần, mở vào/, 'week', /mở.sau.7.ngày/],
    ['1 tháng', /^1 tháng, mở vào/, 'month', /mở.sau.\d+.ngày/],
    ['1 năm', /^1 năm, mở vào/, 'year', /mở.sau.36[56].ngày/],
  ] as const)('chọn "%s": dòng tóm tắt, "Xong" bật, xác nhận trả đúng mốc và lựa chọn', async (_l, name, preset, summary) => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name }));
    expect(screen.getByRole('radio', { name })).toBeChecked();
    expect(screen.getByText(summary)).toBeOnTheScreen();
    expect(done()).toBeEnabled();
    await user.press(done());
    expect(onDone).toHaveBeenCalledTimes(1);
    const [at, p] = onDone.mock.calls[0];
    expect(p).toBe(preset);
    expect(at).toBeGreaterThan(Date.now() + 6 * DAY);
  });

  it('mở lại với lựa chọn nhanh cũ: chip đó được đánh dấu', async () => {
    await open(Date.now() + 30 * DAY, 'month');
    expect(screen.getByRole('radio', { name: /^1 tháng, mở vào/ })).toBeChecked();
  });

  it('mở lại với giá trị tùy chỉnh: mở sẵn khối "Tùy chỉnh"', async () => {
    await open(Date.now() + 10 * DAY, null);
    expect(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' })).toBeChecked();
    expect(mockPicker.props).toBeDefined();
  });

  it('"Tùy chỉnh" lần đầu: lấy sẵn ngày mai làm điểm khởi đầu, giới hạn bộ chọn trong 1 phút đến 10 năm', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    const p = mockPicker.props as PickerProps;
    expect(p.value.getTime()).toBeGreaterThan(Date.now() + DAY - 120_000);
    expect(p.maximumDate.getTime()).toBeGreaterThan(Date.now() + 3650 * DAY);
    expect(done()).toBeEnabled();
  });

  it('tùy chỉnh trong quá khứ: lỗi "ít nhất 1 phút", "Xong" vô hiệu', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    await act(async () => mockPicker.props?.onValueChange({}, new Date(Date.now() - 3600_000)));
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
    expect(done()).toBeDisabled();
  });

  it('tùy chỉnh dưới 1 phút: cũng là lỗi', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    await act(async () => mockPicker.props?.onValueChange({}, new Date(Date.now() + 30_000)));
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
  });

  it('tùy chỉnh quá 10 năm: lỗi "trong vòng 10 năm"', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    await act(async () => mockPicker.props?.onValueChange({}, new Date(Date.now() + 11 * 365 * DAY)));
    expect(screen.getByText('Chọn thời điểm trong vòng 10 năm')).toBeOnTheScreen();
    expect(done()).toBeDisabled();
  });

  it('tùy chỉnh hợp lệ: tóm tắt "mở sau X ngày", "Xong" trả preset null', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    await act(async () => mockPicker.props?.onValueChange({}, new Date(Date.now() + 40 * DAY)));
    expect(screen.getByText(/mở.sau.40.ngày/)).toBeOnTheScreen();
    await user.press(done());
    expect(onDone).toHaveBeenCalledWith(expect.any(Number), null);
  });

  it('tùy chỉnh dưới 1 ngày: tóm tắt theo giờ phút', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: 'Tùy chỉnh ngày giờ' }));
    await act(async () => mockPicker.props?.onValueChange({}, new Date(Date.now() + 5 * 3600_000 + 30 * 60_000 + 5000)));
    expect(screen.getByText(/mở.sau.5.giờ.(29|30).phút/)).toBeOnTheScreen();
  });

  it('"Hủy" không gọi onDone', async () => {
    const user = await open();
    await user.press(screen.getByRole('radio', { name: /^1 tuần, mở vào/ }));
    await user.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('giá trị cũ đã gần/quá hạn: hiện lỗi, "Xong" vô hiệu, không đóng', async () => {
    const user = await open(Date.now() + 5000, null);
    expect(screen.getByText('Thời điểm mở phải sau hiện tại ít nhất 1 phút')).toBeOnTheScreen();
    expect(done()).toBeDisabled();
    await user.press(done());
    expect(onDone).not.toHaveBeenCalled();
  });
});
