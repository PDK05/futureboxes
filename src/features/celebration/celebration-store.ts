import type { CelebrationRequest } from './celebration-model';

/**
 * Kho nhỏ điều khiển lớp phủ hiệu ứng (không dùng route): `showCelebration` trả Promise hoàn tất khi hiệu ứng xong
 * hoặc bị bỏ qua (`'done'`), hoặc khi bị nhường chỗ cho một điều hướng khác (`'preempted'`, E11: chạm thông báo của
 * hộp khác lúc đang xem hiệu ứng; hook gọi phải KHÔNG điều hướng tiếp sang Chi tiết). Không có `CelebrationHost` nào đang gắn (test, màn chưa dựng) thì hoàn tất NGAY để không bao giờ
 * chặn việc điều hướng sang Chi tiết. Trạng thái chỉ nằm trong bộ nhớ: tắt ứng dụng giữa hiệu ứng thì không phát lại (E5, E12).
 */
export type CelebrationOutcome = 'done' | 'preempted';

/** `leaving`: hiệu ứng đã xong/bỏ qua, lớp phủ đang mờ chéo rồi sẽ được gỡ. */
export type ActiveCelebration = { key: number; request: CelebrationRequest; leaving: boolean };

type Listener = () => void;

let active: ActiveCelebration | null = null;
let resolveActive: ((outcome: CelebrationOutcome) => void) | null = null;
let hosts = 0;
let counter = 0;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getActive(): ActiveCelebration | null {
  return active;
}

/** Host gọi khi gắn/gỡ để biết có ai hiển thị hiệu ứng hay không. */
export function registerHost(): () => void {
  hosts += 1;
  return () => {
    hosts -= 1;
    if (hosts === 0) completeActive();
  };
}

/** Kết thúc yêu cầu đang phát: gỡ ngay (không mờ chéo). */
function completeActive(outcome: CelebrationOutcome = 'done') {
  const resolve = resolveActive;
  resolveActive = null;
  if (active !== null) {
    active = null;
    emit();
  }
  resolve?.(outcome);
}

/** Phát hiệu ứng; hoàn tất khi xong hoặc bỏ qua. Yêu cầu mới sẽ kết thúc yêu cầu đang phát (nếu có). */
export function showCelebration(request: CelebrationRequest): Promise<CelebrationOutcome> {
  if (hosts === 0) return Promise.resolve('done');
  completeActive('preempted');
  return new Promise<CelebrationOutcome>((resolve) => {
    resolveActive = resolve;
    counter += 1;
    active = { key: counter, request, leaving: false };
    emit();
  });
}

/**
 * Hiệu ứng xong hoặc bị bỏ qua (do host gọi): hoàn tất Promise NGAY (hook điều hướng sang Chi tiết) và đánh dấu
 * `leaving` để lớp phủ mờ chéo. Chỉ có tác dụng nếu `key` còn là hiệu ứng đang phát.
 */
export function finishCelebration(key: number): void {
  if (!active || active.key !== key || active.leaving) return;
  active = { ...active, leaving: true };
  const resolve = resolveActive;
  resolveActive = null;
  emit();
  resolve?.('done');
}

/**
 * Nhường chỗ cho điều hướng khác (E11, chạm thông báo): gỡ lớp phủ ngay và hoàn tất Promise đang chờ bằng `'preempted'`
 * để hook không điều hướng đè. Không có hiệu ứng nào thì không làm gì (trả `false`). Hiệu ứng đã xong và đang mờ chéo
 * (Promise đã hoàn tất `'done'`) chỉ bị gỡ lớp phủ.
 */
export function preemptCelebration(): boolean {
  if (active === null) return false;
  completeActive('preempted');
  return true;
}

/** Gỡ lớp phủ sau khi mờ chéo xong. */
export function removeCelebration(key: number): void {
  if (active?.key !== key) return;
  active = null;
  emit();
}

/** Chỉ dùng trong test. */
export function resetCelebrationStore(): void {
  completeActive();
  hosts = 0;
  counter = 0;
  listeners.clear();
}
