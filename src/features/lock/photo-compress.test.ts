import { ImageManipulator } from 'expo-image-manipulator';

import { PHOTO_JPEG_QUALITY, compressPhoto, computeTargetSize } from './photo-compress';

const mockContext = { resize: jest.fn(), renderAsync: jest.fn(), release: jest.fn() };
const mockImage = { saveAsync: jest.fn(), release: jest.fn() };

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(ImageManipulator.manipulate).mockReturnValue(mockContext as never);
  mockContext.renderAsync.mockResolvedValue(mockImage);
  mockImage.saveAsync.mockResolvedValue({ uri: 'file:///cache/out.jpg', width: 1500, height: 2000 });
});

describe('computeTargetSize', () => {
  it('ảnh ngang lớn: cạnh dài về 2048, giữ tỉ lệ', () => {
    expect(computeTargetSize({ width: 4000, height: 3000 })).toEqual({ width: 2048, height: 1536 });
  });
  it('ảnh dọc lớn: cạnh dài (chiều cao) về 2048', () => {
    expect(computeTargetSize({ width: 3000, height: 4000 })).toEqual({ width: 1536, height: 2048 });
  });
  it('ảnh vuông lớn', () => {
    expect(computeTargetSize({ width: 5000, height: 5000 })).toEqual({ width: 2048, height: 2048 });
  });
  it('ảnh nhỏ hơn hoặc bằng 2048 không phóng to', () => {
    expect(computeTargetSize({ width: 800, height: 600 })).toBeNull();
    expect(computeTargetSize({ width: 2048, height: 1000 })).toBeNull();
  });
  it('ảnh cực dẹt: cạnh ngắn không xuống 0', () => {
    expect(computeTargetSize({ width: 40000, height: 3 })).toEqual({ width: 2048, height: 1 });
  });
  it('kích thước không hợp lệ thì không đổi kích thước', () => {
    expect(computeTargetSize({ width: 0, height: 0 })).toBeNull();
  });
});

describe('compressPhoto', () => {
  it('ảnh lớn ngang: resize theo chiều rộng, lưu JPEG 80%, trả kích thước thật', async () => {
    const result = await compressPhoto('file:///in.jpg', { width: 4000, height: 3000 });
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///in.jpg');
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 2048 });
    expect(mockImage.saveAsync).toHaveBeenCalledWith({ compress: PHOTO_JPEG_QUALITY, format: 'jpeg' });
    expect(PHOTO_JPEG_QUALITY).toBe(0.8);
    expect(result).toEqual({ uri: 'file:///cache/out.jpg', width: 1500, height: 2000 });
  });

  it('ảnh lớn dọc: resize theo chiều cao', async () => {
    await compressPhoto('file:///in.jpg', { width: 3000, height: 4000 });
    expect(mockContext.resize).toHaveBeenCalledWith({ height: 2048 });
  });

  it('ảnh nhỏ: không resize nhưng vẫn xuất JPEG', async () => {
    await compressPhoto('file:///in.png', { width: 800, height: 600 });
    expect(mockContext.resize).not.toHaveBeenCalled();
    expect(mockImage.saveAsync).toHaveBeenCalledWith({ compress: 0.8, format: 'jpeg' });
  });

  it('lỗi nén thì ném lỗi và vẫn giải phóng tài nguyên', async () => {
    mockImage.saveAsync.mockRejectedValue(new Error('boom'));
    await expect(compressPhoto('file:///in.jpg', { width: 10, height: 10 })).rejects.toThrow('boom');
    expect(mockImage.release).toHaveBeenCalled();
    expect(mockContext.release).toHaveBeenCalled();
  });
});
