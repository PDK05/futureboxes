import { EMPTY_DRAFT, createSession, isDraftDirty } from './create-session';

beforeEach(() => createSession.reset());

describe('createSession', () => {
  it('mới tạo: trống, không "đã có dữ liệu" (loại hộp không tính)', () => {
    createSession.setType('goal');
    expect(isDraftDirty(createSession.get())).toBe(false);
  });

  it('văn bản chỉ có khoảng trắng không tính là dữ liệu', () => {
    createSession.setContent('   \n ');
    expect(isDraftDirty(createSession.get())).toBe(false);
    createSession.setContent('a');
    expect(isDraftDirty(createSession.get())).toBe(true);
  });

  it('ảnh, câu hỏi, thời điểm mở mỗi thứ đều làm biểu mẫu "đã có dữ liệu"', () => {
    createSession.addPhotos([{ id: 'p1', uri: 'file:///a.jpg', width: 10, height: 10 }]);
    expect(isDraftDirty(createSession.get())).toBe(true);
    createSession.removePhoto('p1');
    expect(isDraftDirty(createSession.get())).toBe(false);
    createSession.setReflectionQuestion('Có không?');
    expect(isDraftDirty(createSession.get())).toBe(true);
    createSession.setReflectionQuestion('');
    createSession.setUnlock(123, 'week');
    expect(isDraftDirty(createSession.get())).toBe(true);
    expect(createSession.get().unlockPreset).toBe('week');
  });

  it('reset đưa về trạng thái trống và báo cho người nghe', () => {
    const listener = jest.fn();
    const off = createSession.subscribe(listener);
    createSession.setContent('x');
    createSession.reset();
    expect(createSession.get()).toBe(EMPTY_DRAFT);
    expect(listener).toHaveBeenCalledTimes(2);
    off();
  });

  it('Kỷ niệm: câu hỏi giữ tạm (ẩn) không làm biểu mẫu "đã có dữ liệu"; loại khác thì có', () => {
    createSession.setType('memory');
    createSession.setReflectionQuestion('Câu hỏi cũ');
    expect(isDraftDirty(createSession.get())).toBe(false);
    createSession.setType('goal');
    expect(isDraftDirty(createSession.get())).toBe(true);
  });

  it('đánh dấu ảnh mất; bỏ ảnh đó thì hết đánh dấu', () => {
    createSession.addPhotos([{ id: 'p1', uri: 'file:///a.jpg', width: 1, height: 1 }]);
    createSession.flagMissingPhotos(['p1']);
    expect(createSession.get().missingPhotoIds).toEqual(['p1']);
    createSession.removePhoto('p1');
    expect(createSession.get().missingPhotoIds).toEqual([]);
  });

  it('đánh dấu thời điểm mở hết hạn; chọn lại thời điểm thì xóa đánh dấu', () => {
    createSession.flagUnlockExpired();
    expect(createSession.get().unlockExpired).toBe(true);
    createSession.setUnlock(999, null);
    expect(createSession.get().unlockExpired).toBe(false);
  });
});
