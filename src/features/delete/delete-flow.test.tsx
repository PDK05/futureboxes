import { act, fireEvent, renderHook, screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/render';
import { MOCK_ARCHIVE_ITEMS } from '../archive/archive-fixtures';
import { ArchiveView } from '../archive/archive-view';
import { DeleteCapsuleDialog } from './delete-capsule-dialog';
import { useDeleteFlow } from './use-delete-flow';

function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('DeleteCapsuleDialog', () => {
  it('hiện tiêu đề, nội dung và hai nút; "Hủy" gọi onCancel', async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await renderWithProviders(<DeleteCapsuleDialog visible deleting={false} onConfirm={onConfirm} onCancel={onCancel} />);
    const user = userEvent.setup();
    expect(screen.getByText('Xóa hộp này?')).toBeOnTheScreen();
    expect(screen.getByText(/Thao tác không thể hoàn tác\./)).toBeOnTheScreen();
    expect(screen.getByText(/Ảnh của hộp cũng sẽ bị xóa khỏi máy\./)).toBeOnTheScreen();
    await user.press(screen.getByText('Hủy'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await user.press(screen.getByLabelText('Xóa hộp, không thể hoàn tác'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('đang xóa: nút Xóa có vòng quay, hai nút vô hiệu', async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await renderWithProviders(<DeleteCapsuleDialog visible deleting onConfirm={onConfirm} onCancel={onCancel} />);
    const user = userEvent.setup();
    await user.press(screen.getByText('Hủy'));
    await user.press(screen.getByLabelText('Đang xóa'));
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Đang xóa')).toBeDisabled();
  });

  it('không hiện khi visible=false', async () => {
    await renderWithProviders(<DeleteCapsuleDialog visible={false} deleting={false} onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.queryByText('Xóa hộp này?')).not.toBeOnTheScreen();
  });
});

describe('useDeleteFlow', () => {
  const setup = async (onConfirmDelete: (id: string) => Promise<void>) => {
    const onDeleted = jest.fn();
    const onError = jest.fn();
    const hook = await renderHook(() => useDeleteFlow({ onConfirmDelete, onDeleted, onError }));
    return { ...hook, onDeleted, onError };
  };

  it('request mở, cancel đóng, không gọi xóa', async () => {
    const del = jest.fn(() => Promise.resolve());
    const { result } = await setup(del);
    await act(async () => result.current.request('a'));
    expect(result.current.targetId).toBe('a');
    await act(async () => result.current.cancel());
    expect(result.current.targetId).toBeNull();
    expect(del).not.toHaveBeenCalled();
  });

  it('xác nhận: deleting rồi đóng và gọi onDeleted; chạm hai lần chỉ xóa một lần (E7)', async () => {
    const d = deferred();
    const del = jest.fn(() => d.promise);
    const { result, onDeleted } = await setup(del);
    await act(async () => result.current.request('a'));
    await act(async () => {
      result.current.confirm();
      result.current.confirm();
    });
    expect(result.current.state).toBe('deleting');
    expect(del).toHaveBeenCalledTimes(1);
    expect(del).toHaveBeenCalledWith('a');
    // đang xóa: hủy bị bỏ qua
    await act(async () => result.current.cancel());
    expect(result.current.targetId).toBe('a');
    await act(async () => d.resolve());
    expect(result.current.targetId).toBeNull();
    expect(result.current.state).toBe('idle');
    expect(onDeleted).toHaveBeenCalledWith('a');
  });

  it('lỗi: đóng hộp thoại, state=error, gọi onError; thử lại được', async () => {
    const del = jest.fn().mockRejectedValueOnce(new Error('db')).mockResolvedValueOnce(undefined);
    const { result, onError, onDeleted } = await setup(del);
    await act(async () => result.current.request('a'));
    await act(async () => result.current.confirm());
    expect(result.current.targetId).toBeNull();
    expect(result.current.state).toBe('error');
    expect(onError).toHaveBeenCalledWith('a');
    await act(async () => result.current.request('a'));
    expect(result.current.state).toBe('idle');
    await act(async () => result.current.confirm());
    expect(onDeleted).toHaveBeenCalledWith('a');
  });
});

describe('ArchiveView: vuốt xóa', () => {
  const base = {
    status: 'ready' as const,
    items: MOCK_ARCHIVE_ITEMS,
    onItemPress: jest.fn(),
    onBack: jest.fn(),
    onRetry: jest.fn(),
    onCreate: jest.fn(),
  };

  it('mỗi dòng có nút "Xóa" sau lớp vuốt (đóng thì chưa chạm được); hành động trợ năng "Xóa" gọi onDeleteRequest đúng id', async () => {
    const onDeleteRequest = jest.fn();
    await renderWithProviders(<ArchiveView {...base} onDeleteRequest={onDeleteRequest} />);
    expect(screen.getByTestId('archive-row-delete-mock-goal', { includeHiddenElements: true })).toHaveAccessibleName('Xóa');
    await fireEvent(screen.getByTestId('archive-row-mock-decision'), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onDeleteRequest).toHaveBeenCalledWith('mock-decision');
    expect(onDeleteRequest).toHaveBeenCalledTimes(1);
  });

  it('không truyền onDeleteRequest: không có nút Xóa', async () => {
    await renderWithProviders(<ArchiveView {...base} />);
    expect(screen.queryByTestId('archive-row-delete-mock-goal')).not.toBeOnTheScreen();
  });

  it('thông báo "Đã xóa hộp" hiện qua notice', async () => {
    await renderWithProviders(<ArchiveView {...base} notice={{ text: 'Đã xóa hộp', nonce: 1 }} />);
    expect(screen.getByText('Đã xóa hộp')).toBeOnTheScreen();
  });

  it('xóa hộp cuối: chuyển sang trạng thái trống', async () => {
    const { rerender } = await renderWithProviders(<ArchiveView {...base} items={[MOCK_ARCHIVE_ITEMS[0]]} onDeleteRequest={jest.fn()} />);
    await rerender(<ArchiveView {...base} items={[]} onDeleteRequest={jest.fn()} />);
    expect(await screen.findByText('Chưa có hộp nào được mở')).toBeOnTheScreen();
  });
});
