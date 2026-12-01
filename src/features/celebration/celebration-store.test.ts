import { requestForAnswer, requestForNostalgia } from './celebration-model';
import {
  finishCelebration,
  getActive,
  preemptCelebration,
  registerHost,
  removeCelebration,
  resetCelebrationStore,
  showCelebration,
  subscribe,
} from './celebration-store';

beforeEach(() => resetCelebrationStore());

describe('showCelebration', () => {
  it('không có Host: hoàn tất ngay bằng done, không để lại trạng thái', async () => {
    await expect(showCelebration(requestForAnswer(true))).resolves.toBe('done');
    expect(getActive()).toBeNull();
  });

  it('có Host: giữ Promise tới khi finish, rồi đánh dấu leaving; removeCelebration gỡ hẳn', async () => {
    registerHost();
    const done = jest.fn();
    void showCelebration(requestForAnswer(4)).then(done);
    const key = getActive()!.key;
    expect(getActive()).toMatchObject({ leaving: false, request: { variant: 'cheer' } });
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    finishCelebration(key);
    await Promise.resolve();
    expect(done).toHaveBeenCalledWith('done');
    expect(getActive()?.leaving).toBe(true);
    finishCelebration(key); // gọi lại không hoàn tất lần hai
    removeCelebration(key);
    expect(getActive()).toBeNull();
  });

  it('finish/remove sai key (hiệu ứng cũ) bị bỏ qua', async () => {
    registerHost();
    void showCelebration(requestForAnswer(true));
    const key = getActive()!.key;
    finishCelebration(key + 1);
    removeCelebration(key + 1);
    expect(getActive()).toMatchObject({ key, leaving: false });
  });

  it('yêu cầu mới thay yêu cầu đang phát: yêu cầu cũ nhận preempted', async () => {
    registerHost();
    const first = showCelebration(requestForAnswer(true));
    void showCelebration(requestForNostalgia(undefined));
    await expect(first).resolves.toBe('preempted');
    expect(getActive()?.request.variant).toBe('nostalgia');
  });

  it('Host gỡ giữa chừng: Promise hoàn tất done (không treo điều hướng)', async () => {
    const unregister = registerHost();
    const p = showCelebration(requestForAnswer(false));
    unregister();
    await expect(p).resolves.toBe('done');
    expect(getActive()).toBeNull();
  });

  it('còn một Host khác thì gỡ một Host không kết thúc hiệu ứng', async () => {
    registerHost();
    const unregister = registerHost();
    void showCelebration(requestForAnswer(false));
    unregister();
    expect(getActive()).not.toBeNull();
  });

  it('thông báo cho người nghe mỗi lần đổi trạng thái', () => {
    registerHost();
    const listener = jest.fn();
    const off = subscribe(listener);
    void showCelebration(requestForAnswer(3));
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    finishCelebration(getActive()!.key);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('preemptCelebration (E11)', () => {
  it('không có hiệu ứng: trả false, không làm gì', () => {
    expect(preemptCelebration()).toBe(false);
  });

  it('đang phát: gỡ lớp phủ ngay, Promise nhận preempted', async () => {
    registerHost();
    const p = showCelebration(requestForAnswer(5));
    expect(preemptCelebration()).toBe(true);
    expect(getActive()).toBeNull();
    await expect(p).resolves.toBe('preempted');
  });

  it('đã xong và đang mờ chéo: Promise vẫn là done, lớp phủ được gỡ ngay', async () => {
    registerHost();
    const p = showCelebration(requestForAnswer(5));
    finishCelebration(getActive()!.key);
    expect(preemptCelebration()).toBe(true);
    expect(getActive()).toBeNull();
    await expect(p).resolves.toBe('done');
  });

  it('gọi lần hai không còn gì để nhường', () => {
    registerHost();
    void showCelebration(requestForAnswer(5));
    preemptCelebration();
    expect(preemptCelebration()).toBe(false);
  });
});
