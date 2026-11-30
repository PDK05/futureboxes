import * as ImagePicker from 'expo-image-picker';

import { pickPhotos } from './use-photo-picker';

jest.mock('expo-image-picker', () => ({
  getMediaLibraryPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const perm = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain, status: granted ? 'granted' : 'denied', expires: 'never' }) as never;
const asset = (n: number, extra: object = {}) => ({ uri: `file:///a${n}.jpg`, width: 40, height: 30, type: 'image', ...extra });

const mocked = jest.mocked(ImagePicker);

beforeEach(() => {
  jest.resetAllMocks();
});

describe('pickPhotos', () => {
  it('đủ 3 ảnh: không mở bộ chọn', async () => {
    expect(await pickPhotos(3)).toEqual({ status: 'full' });
    expect(mocked.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('đã cấp quyền: không hỏi lại, giới hạn bằng 3 trừ số ảnh hiện có', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(true));
    mocked.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset(1)] } as never);
    const r = await pickPhotos(1);
    expect(mocked.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
    expect(mocked.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ selectionLimit: 2, allowsMultipleSelection: true, mediaTypes: ['images'] }),
    );
    expect(r).toMatchObject({ status: 'picked', failed: 0, overLimit: 0 });
  });

  it('chưa hỏi: xin quyền, được cấp thì mở bộ chọn', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(false, true));
    mocked.requestMediaLibraryPermissionsAsync.mockResolvedValue(perm(true));
    mocked.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null } as never);
    expect(await pickPhotos(0)).toEqual({ status: 'canceled' });
    expect(mocked.requestMediaLibraryPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('xin quyền bị từ chối: trả "denied", không mở bộ chọn', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(false, true));
    mocked.requestMediaLibraryPermissionsAsync.mockResolvedValue(perm(false, false));
    expect(await pickPhotos(0)).toEqual({ status: 'denied', canAskAgain: false });
    expect(mocked.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('đã từ chối từ trước (không hỏi lại được): không xin lại, trả "denied"', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(false, false));
    expect(await pickPhotos(0)).toEqual({ status: 'denied', canAskAgain: false });
    expect(mocked.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
  });

  it('trả về nhiều hơn số còn lại: chỉ nhận đủ số còn lại, báo phần bị bỏ', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(true));
    mocked.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset(1), asset(2), asset(3)] } as never);
    const r = await pickPhotos(2);
    expect(r).toMatchObject({ status: 'picked', overLimit: 2 });
    if (r.status === 'picked') expect(r.photos).toHaveLength(1);
  });

  it('có tệp không phải ảnh hoặc không có đường dẫn: bỏ và đếm là lỗi', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(true));
    mocked.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [asset(1), asset(2, { type: 'video' }), asset(3, { uri: '' })],
    } as never);
    const r = await pickPhotos(0);
    expect(r).toMatchObject({ status: 'picked', failed: 2 });
    if (r.status === 'picked') expect(r.photos.map((p) => p.uri)).toEqual(['file:///a1.jpg']);
  });

  it('mã ảnh cục bộ không trùng nhau', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockResolvedValue(perm(true));
    mocked.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset(1), asset(2)] } as never);
    const r = await pickPhotos(0);
    if (r.status !== 'picked') throw new Error('phải chọn được');
    expect(new Set(r.photos.map((p) => p.id)).size).toBe(2);
  });

  it('bộ chọn ném lỗi: trả "error" thay vì ném tiếp', async () => {
    mocked.getMediaLibraryPermissionsAsync.mockRejectedValue(new Error('boom'));
    expect(await pickPhotos(0)).toEqual({ status: 'error' });
  });
});
