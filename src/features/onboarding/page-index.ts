/** Trang gần nhất với vị trí cuộn ngang (đã kẹp trong [0, count - 1]). Logic thuần, dễ kiểm thử. */
export function pageIndexFromOffset(offsetX: number, pageWidth: number, count: number): number {
  if (pageWidth <= 0 || count <= 0) return 0;
  const index = Math.round(offsetX / pageWidth);
  return Math.min(count - 1, Math.max(0, index));
}
