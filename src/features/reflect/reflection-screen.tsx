import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { ReflectionView } from './reflection-view';
import { useReflect } from './use-reflect';

/** F9: màn Tự đánh giá. Nối `ReflectionView` (trình bày thuần) với dữ liệu thật qua `useReflect`. */
export function ReflectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reflect = useReflect(id ?? '');
  const theme = useTheme();

  // Đang đọc hộp hoặc đang rời màn: chỉ nền, không lộ nội dung.
  if (!reflect.loaded) {
    return <View testID="reflect-loading" style={{ flex: 1, backgroundColor: theme.color.bg.base }} />;
  }
  return (
    <ReflectionView
      type={reflect.loaded.type}
      question={reflect.loaded.question}
      submitState={reflect.submitState}
      onSubmit={reflect.onSubmit}
      onBack={reflect.onBack}
    />
  );
}
