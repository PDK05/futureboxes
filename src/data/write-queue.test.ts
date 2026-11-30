import { enqueueWrite } from './write-queue';

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

describe('enqueueWrite', () => {
  it('chạy tuần tự, không chồng nhau', async () => {
    const log: string[] = [];
    const a = enqueueWrite(async () => {
      log.push('a:start');
      await tick();
      log.push('a:end');
    });
    const b = enqueueWrite(async () => {
      log.push('b:start');
      log.push('b:end');
    });
    await Promise.all([a, b]);
    expect(log).toEqual(['a:start', 'a:end', 'b:start', 'b:end']);
  });

  it('một tác vụ lỗi không chặn tác vụ sau và vẫn báo lỗi cho người gọi', async () => {
    const failed = enqueueWrite(() => Promise.reject(new Error('lỗi')));
    const next = enqueueWrite(async () => 42);
    await expect(failed).rejects.toThrow('lỗi');
    await expect(next).resolves.toBe(42);
  });
});
