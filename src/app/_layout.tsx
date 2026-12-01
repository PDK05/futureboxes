import { BeVietnamPro_400Regular } from '@expo-google-fonts/be-vietnam-pro/400Regular';
import { BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro/600SemiBold';
import { BeVietnamPro_700Bold } from '@expo-google-fonts/be-vietnam-pro/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SchemaTooNewError } from '@/data/migrations';
import { initDataLayer } from '@/data/init';
import { vi } from '@/i18n/vi';
import { CelebrationHost } from '@/features/celebration/celebration-host';
import { configureForegroundNotifications, reconcileNotifications } from '@/features/notifications';
import { useNotificationObserver } from '@/features/notifications/use-notification-observer';
import {
  resolveOnboardingDone,
  wasLaunchedFromCapsuleNotification,
} from '@/features/onboarding/launch-gate';
import {
  OnboardingContext,
  useBypassOnboardingOnNotification,
} from '@/features/onboarding/onboarding-state';
import { darkTheme, space } from '@/theme';

void SplashScreen.preventAutoHideAsync();
configureForegroundNotifications();
// Nền gốc cùng màu chủ đề để không nháy trắng khi chuyển màn hình.
SystemUI.setBackgroundColorAsync(darkTheme.color.bg.base).catch(() => {});

type LaunchState = 'loading' | 'ready' | 'error' | 'schemaTooNew';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  });
  const fontsSettled = fontsLoaded || fontError !== null;

  const [state, setState] = useState<LaunchState>('loading');
  const [onboardingDone, setOnboardingDone] = useState(false);
  const markOnboardingDone = useCallback(() => setOnboardingDone(true), []);
  const onboarding = useMemo(
    () => ({ done: onboardingDone, markDone: markOnboardingDone }),
    [onboardingDone, markOnboardingDone],
  );
  useBypassOnboardingOnNotification(state === 'ready' && !onboardingDone, markOnboardingDone);
  // Chỉ xử lý chạm thông báo khi dữ liệu đã sẵn sàng (F7: chờ F1 xong).
  useNotificationObserver(state === 'ready');

  const start = useCallback(() => {
    initDataLayer()
      .then(({ onboardingCompleted }) => {
        // F1 bước 6: thông báo ưu tiên hơn cờ giới thiệu (F13 E3).
        setOnboardingDone(
          resolveOnboardingDone({
            completed: onboardingCompleted,
            launchedFromNotification: wasLaunchedFromCapsuleNotification(),
          }),
        );
        setState('ready');
        // F1/F7: đối soát lịch thông báo ở nền, không chặn giao diện.
        void reconcileNotifications();
      })
      .catch((error: unknown) =>
        setState(error instanceof SchemaTooNewError ? 'schemaTooNew' : 'error'),
      );
  }, []);

  useEffect(start, [start]);

  const retry = useCallback(() => {
    setState('loading');
    start();
  }, [start]);

  // Giữ màn hình khởi động (splash) tới khi phông và dữ liệu đều có kết quả.
  useEffect(() => {
    if (fontsSettled && state !== 'loading') void SplashScreen.hideAsync();
  }, [fontsSettled, state]);

  // Phông lỗi vẫn chạy app bằng phông hệ thống thay vì kẹt ở splash.
  if (!fontsSettled) return null;

  if (state === 'ready') {
    return (
      <GestureHandlerRootView style={styles.root}>
        <StatusBar style="light" />
        <OnboardingContext.Provider value={onboarding}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              contentStyle: { backgroundColor: darkTheme.color.bg.base },
            }}>
            {/* F13: chỉ có khi chưa xem giới thiệu; mờ vào, không vuốt quay lại. Xong thì bị gỡ khỏi lịch sử. */}
            <Stack.Protected guard={!onboardingDone} redirectTo="/">
              <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
            </Stack.Protected>
            {/* Mọi route còn lại chỉ vào được sau giới thiệu; chưa xong thì về giới thiệu. */}
            <Stack.Protected guard={onboardingDone} redirectTo="/onboarding">
              <Stack.Screen name="index" />
              <Stack.Screen name="archive/index" />
              <Stack.Screen name="archive/[id]" />
              <Stack.Screen name="capsule/[id]/open" />
              <Stack.Screen name="capsule/[id]/reflect" />
              {/* F3: hiện từ dưới lên như tấm phủ (select-type.md mục 4). */}
              <Stack.Screen name="create/type" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="create/form" />
              <Stack.Screen name="create/preview" />
              {/* F5: màn khóa hộp mờ vào, không vuốt quay lại (đang ghi dữ liệu). */}
              <Stack.Screen name="create/locking" options={{ animation: 'fade', gestureEnabled: false }} />
            </Stack.Protected>
          </Stack>
        </OnboardingContext.Provider>
        {/* F10: lớp phủ hiệu ứng ăn mừng, phủ lên mọi màn khi `showCelebration` được gọi. */}
        <CelebrationHost />
      </GestureHandlerRootView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <AppText variant="title">{vi.appName}</AppText>
      {state === 'loading' && (
        <>
          <ActivityIndicator color={darkTheme.color.accent.main} />
          <AppText variant="body" color="secondary">
            {vi.launch.preparing}
          </AppText>
        </>
      )}
      {state === 'schemaTooNew' && (
        <AppText variant="body" color="secondary" style={styles.message}>
          {vi.launch.schemaTooNew}
        </AppText>
      )}
      {state === 'error' && (
        <>
          <AppText variant="heading" accessibilityRole="alert">
            {vi.launch.errorTitle}
          </AppText>
          <AppText variant="body" color="secondary" style={styles.message}>
            {vi.launch.errorMessage}
          </AppText>
          <Button
            label={vi.launch.retry}
            accessibilityLabel={vi.launch.retryA11y}
            onPress={retry}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    padding: space[6],
    backgroundColor: darkTheme.color.bg.base,
  },
  message: { textAlign: 'center' },
});
