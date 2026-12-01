// F14: thành phần trạng thái trống dùng chung (AC 14.3: có hình; AC 14.4: nút hành động).
import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '../../test/render';
import { EmptyState } from './empty-state';

async function setup() {
  const onAction = jest.fn();
  await renderWithProviders(
    <EmptyState title="Dòng chính" message="Dòng phụ giải thích." actionLabel="Làm gì đó" onAction={onAction} />,
  );
  return { onAction };
}

describe('EmptyState', () => {
  it('có dòng chính (tiêu đề), dòng phụ và một nút hành động', async () => {
    await setup();
    expect(screen.getByRole('header', { name: 'Dòng chính' })).toBeOnTheScreen();
    expect(screen.getByText('Dòng phụ giải thích.')).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Làm gì đó' })).toBeOnTheScreen();
  });

  it('chạm nút gọi onAction đúng một lần', async () => {
    const { onAction } = await setup();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Làm gì đó' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('có hình minh họa (không chỉ chữ) và hình ẩn khỏi trình đọc màn hình', async () => {
    await setup();
    // Hình hộp chỉ trang trí: có trong cây hiển thị nhưng bị ẩn khỏi cây trợ năng.
    const hasHiddenArt = (node: unknown): boolean => {
      if (!node || typeof node !== 'object') return false;
      const n = node as { props?: Record<string, unknown>; children?: unknown[] | null };
      if (n.props?.importantForAccessibility === 'no-hide-descendants' && n.props?.accessible === false) return true;
      return (n.children ?? []).some(hasHiddenArt);
    };
    const tree = screen.toJSON();
    const decorative = hasHiddenArt(Array.isArray(tree) ? { children: tree } : tree) ? [1] : [];
    expect(decorative.length).toBeGreaterThan(0);
  });
});
