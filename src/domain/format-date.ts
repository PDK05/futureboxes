import type { EpochMs } from './capsule';

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/** "08:00 ngày 01/12/2026", theo múi giờ thiết bị (24 giờ, không dùng Intl). */
export function formatUnlockDateTime(ms: EpochMs): string {
  const d = new Date(ms);
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const date = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  return `${time} ngày ${date}`;
}

/** "01/12/2026". */
export function formatDateOnly(ms: EpochMs): string {
  const d = new Date(ms);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** "08:00" (24 giờ). */
export function formatTimeOnly(ms: EpochMs): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
