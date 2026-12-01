import { type ReactElement, type ReactNode } from 'react';
import { render } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialMetrics}>{children}</SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Render có SafeAreaProvider (các thành phần giao diện dùng vùng an toàn); `rerender` giữ nguyên provider. */
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
