import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { SchemaTooNewError } from '@/data/migrations';
import { initDataLayer } from '@/data/init';

void SplashScreen.preventAutoHideAsync();

type LaunchState = 'loading' | 'ready' | 'error' | 'schemaTooNew';

// Tạm thời: màn chờ/lỗi khởi động đơn giản, giao diện thật làm ở bước UI (screen `launch`).
export default function RootLayout() {
  const [state, setState] = useState<LaunchState>('loading');

  const start = useCallback(() => {
    initDataLayer()
      .then(() => setState('ready'))
      .catch((error: unknown) =>
        setState(error instanceof SchemaTooNewError ? 'schemaTooNew' : 'error'),
      );
  }, []);

  useEffect(start, [start]);

  const retry = useCallback(() => {
    setState('loading');
    start();
  }, [start]);

  useEffect(() => {
    if (state !== 'loading') void SplashScreen.hideAsync();
  }, [state]);

  if (state === 'ready') return <Stack />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>FutureBoxes</Text>
      {state === 'loading' && (
        <>
          <ActivityIndicator />
          <Text>Đang chuẩn bị dữ liệu...</Text>
        </>
      )}
      {state === 'schemaTooNew' && (
        <Text style={styles.message}>
          Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục.
        </Text>
      )}
      {state === 'error' && (
        <>
          <Text style={styles.heading}>Không thể tải dữ liệu</Text>
          <Text style={styles.message}>Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thử lại tải dữ liệu"
            onPress={retry}
            style={styles.button}>
            <Text>Thử lại</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { fontSize: 24, fontWeight: '600' },
  heading: { fontSize: 18, fontWeight: '600' },
  message: { textAlign: 'center' },
  button: { paddingHorizontal: 20, paddingVertical: 10, borderWidth: 1, borderRadius: 8 },
});
