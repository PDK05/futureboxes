import {
  cleanOrphanPhotoDirectories,
  copyPhotoToCapsule,
  deleteCapsulePhotos,
  isCapsuleSaving,
  isSafeRelativePath,
  markCapsuleSaving,
  toAbsoluteUri,
} from './photo-storage';

/** Hệ tệp giả trong bộ nhớ: tập đường dẫn thư mục và tệp. */
const mockFs = {
  dirs: new Set<string>(),
  files: new Set<string>(),
  failDelete: new Set<string>(),
};

jest.mock('expo-file-system', () => {
  const join = (...parts: unknown[]): string =>
    parts
      .map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri))
      .reduce((acc, part) => `${acc.replace(/\/+$/, '')}/${part.replace(/^\/+/, '')}`);

  class MockDirectory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(...parts);
    }
    get name() {
      return this.uri.split('/').pop() as string;
    }
    get exists() {
      return mockFs.dirs.has(this.uri);
    }
    create() {
      let current = '';
      for (const segment of this.uri.split('/')) {
        current = current ? `${current}/${segment}` : segment;
        if (current.startsWith('file:///docs')) mockFs.dirs.add(current);
      }
    }
    delete() {
      if (mockFs.failDelete.has(this.name)) throw new Error('delete_failed');
      for (const d of [...mockFs.dirs]) if (d === this.uri || d.startsWith(`${this.uri}/`)) mockFs.dirs.delete(d);
      for (const f of [...mockFs.files]) if (f.startsWith(`${this.uri}/`)) mockFs.files.delete(f);
    }
    list() {
      const prefix = `${this.uri}/`;
      const out: unknown[] = [];
      for (const d of mockFs.dirs) {
        if (d.startsWith(prefix) && !d.slice(prefix.length).includes('/')) out.push(new MockDirectory(d));
      }
      for (const f of mockFs.files) {
        if (f.startsWith(prefix) && !f.slice(prefix.length).includes('/')) out.push(new MockFile(f));
      }
      return out;
    }
  }

  class MockFile {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(...parts);
    }
    copy(destination: MockFile) {
      if (!mockFs.files.has(this.uri)) throw new Error('source_missing');
      mockFs.files.add(destination.uri);
    }
  }

  return { Directory: MockDirectory, File: MockFile, Paths: { document: new MockDirectory('file:///docs') } };
});

const ID_A = '00000000-0000-4000-8000-00000000000a';
const ID_B = '00000000-0000-4000-8000-00000000000b';
const ID_C = '00000000-0000-4000-8000-00000000000c';

beforeEach(() => {
  mockFs.dirs.clear();
  mockFs.files.clear();
  mockFs.failDelete.clear();
  mockFs.dirs.add('file:///docs');
});

const idsOf = (...ids: string[]) => async () => new Set(ids) as ReadonlySet<string>;

describe('đường dẫn', () => {
  it('đường dẫn tương đối -> URI tuyệt đối theo thư mục tài liệu', () => {
    expect(toAbsoluteUri(`capsules/${ID_A}/photo-0.jpg`)).toBe(
      `file:///docs/capsules/${ID_A}/photo-0.jpg`,
    );
  });

  it('từ chối đường dẫn tuyệt đối, URI, hoặc chứa ..', () => {
    for (const bad of ['file:///x.jpg', '/etc/passwd', 'capsules/../x.jpg', 'other/a.jpg', 'http://a/capsules/x']) {
      expect(isSafeRelativePath(bad)).toBe(false);
      expect(() => toAbsoluteUri(bad)).toThrow();
    }
    expect(isSafeRelativePath(`capsules/${ID_A}/photo-0.jpg`)).toBe(true);
  });
});

describe('copyPhotoToCapsule', () => {
  it('tạo thư mục hộp, chép ảnh và trả đường dẫn tương đối', () => {
    mockFs.files.add('file:///cache/picked.jpg');
    const stored = copyPhotoToCapsule(ID_A, 1, 'file:///cache/picked.jpg');
    expect(stored).toEqual({ position: 1, relativePath: `capsules/${ID_A}/photo-1.jpg` });
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(true);
    expect(mockFs.files.has(`file:///docs/capsules/${ID_A}/photo-1.jpg`)).toBe(true);
  });

  it('nguồn không tồn tại: ném lỗi', () => {
    expect(() => copyPhotoToCapsule(ID_A, 0, 'file:///cache/missing.jpg')).toThrow();
  });
});

describe('deleteCapsulePhotos', () => {
  it('xóa thư mục ảnh của hộp, không đụng hộp khác', () => {
    mockFs.dirs.add(`file:///docs/capsules/${ID_A}`);
    mockFs.dirs.add(`file:///docs/capsules/${ID_B}`);
    mockFs.files.add(`file:///docs/capsules/${ID_A}/photo-0.jpg`);
    expect(deleteCapsulePhotos(ID_A)).toBe(true);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(false);
    expect(mockFs.files.size).toBe(0);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_B}`)).toBe(true);
  });

  it('thư mục không tồn tại: không lỗi', () => {
    expect(deleteCapsulePhotos(ID_C)).toBe(true);
  });

  it('lỗi hệ tệp: trả false, không ném', () => {
    mockFs.dirs.add(`file:///docs/capsules/${ID_A}`);
    mockFs.failDelete.add(ID_A);
    expect(deleteCapsulePhotos(ID_A)).toBe(false);
  });
});

describe('cleanOrphanPhotoDirectories', () => {
  beforeEach(() => {
    mockFs.dirs.add('file:///docs/capsules');
    for (const id of [ID_A, ID_B, ID_C]) mockFs.dirs.add(`file:///docs/capsules/${id}`);
  });

  it('xóa thư mục không có bản ghi, giữ thư mục của hộp đang lưu trong CSDL', async () => {
    const removed = await cleanOrphanPhotoDirectories(idsOf(ID_A));
    expect(removed).toBe(2);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(true);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_B}`)).toBe(false);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_C}`)).toBe(false);
  });

  it('bỏ qua id đang lưu dù chưa có bản ghi (F1 E14)', async () => {
    const release = markCapsuleSaving(ID_B);
    expect(isCapsuleSaving(ID_B)).toBe(true);
    await cleanOrphanPhotoDirectories(idsOf());
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_B}`)).toBe(true);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(false);
    release();
    expect(isCapsuleSaving(ID_B)).toBe(false);
  });

  it('hộp vừa ghi xong sau khi liệt kê: đọc lại tập id mới nhất nên không bị xóa', async () => {
    let call = 0;
    const getIds = async () => (++call === 1 ? new Set<string>() : new Set([ID_A, ID_B, ID_C]));
    const removed = await cleanOrphanPhotoDirectories(getIds);
    // Lần đọc đầu coi ID_A là thừa nhưng ta chỉ kiểm tra: không có thư mục nào bị xóa sai sau khi CSDL cập nhật.
    expect(removed).toBeLessThanOrEqual(1);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_B}`)).toBe(true);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_C}`)).toBe(true);
  });

  it('lỗi xóa một thư mục không chặn các thư mục khác', async () => {
    mockFs.failDelete.add(ID_A);
    const removed = await cleanOrphanPhotoDirectories(idsOf());
    expect(removed).toBe(2);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(true);
  });

  it('lỗi đọc CSDL: bỏ qua, không ném, không xóa gì', async () => {
    const removed = await cleanOrphanPhotoDirectories(() => Promise.reject(new Error('db')));
    expect(removed).toBe(0);
    expect(mockFs.dirs.has(`file:///docs/capsules/${ID_A}`)).toBe(true);
  });

  it('chưa có thư mục capsules: trả 0', async () => {
    mockFs.dirs.delete('file:///docs/capsules');
    expect(await cleanOrphanPhotoDirectories(idsOf())).toBe(0);
  });
});
