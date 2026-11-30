import { findMissingPhotos } from './photo-check';

const mockExists = jest.fn<boolean, [string]>();
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return mockExists(this.uri);
    }
  },
}));

const photo = (id: string) => ({ id, uri: `file:///cache/${id}.jpg`, width: 1, height: 1 });

describe('findMissingPhotos', () => {
  it('trả mã các ảnh mà tệp gốc không còn tồn tại', () => {
    mockExists.mockImplementation((uri) => !uri.includes('p2'));
    expect(findMissingPhotos([photo('p1'), photo('p2'), photo('p3')])).toEqual(['p2']);
  });

  it('không có ảnh: rỗng', () => {
    expect(findMissingPhotos([])).toEqual([]);
  });

  it('không xác định được (ném lỗi): coi là còn, không chặn nhầm', () => {
    mockExists.mockImplementation(() => {
      throw new Error('native');
    });
    expect(findMissingPhotos([photo('p1')])).toEqual([]);
  });
});
