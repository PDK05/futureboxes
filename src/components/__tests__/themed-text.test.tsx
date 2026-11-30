import { render, screen } from '@testing-library/react-native';

import { ThemedText } from '@/components/themed-text';

// Smoke test: xác nhận Jest + jest-expo + RNTL chạy được. Xóa khi bắt đầu implement F1.
describe('ThemedText', () => {
  it('renders its children', async () => {
    await render(<ThemedText>Hello FutureBoxes</ThemedText>);
    expect(screen.getByText('Hello FutureBoxes')).toBeOnTheScreen();
  });
});
