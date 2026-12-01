// Thiết lập chung cho Jest: Reanimated chạy bản web/giả lập, rung và bộ nhớ không gọi mã gốc.
require('react-native-reanimated').setUpTests();

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Rigid: 'rigid', Soft: 'soft' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// Gesture Handler (vuốt xóa F12): jestSetup.js của thư viện mock phần mã gốc (nạp qua `setupFiles` trong package.json).
// Reanimated chạy bản web trong Jest nên `getUIRuntimeHolder` của Worklets ném lỗi; bỏ qua bước cài cầu nối UI runtime.
jest.mock('react-native-gesture-handler/src/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => {},
}));
jest.mock('react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => {},
}));
