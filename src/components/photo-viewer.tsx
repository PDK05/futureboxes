import { useCallback, useMemo, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  ActivityIndicator,
  FlatList,
  type ListRenderItemInfo,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { vi } from '@/i18n/vi';
import { minTouch, motion, space, useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2;

type Props = {
  visible: boolean;
  /** Đường dẫn ảnh (tệp tạm ở F4, tệp đã lưu ở F8/F11). */
  uris: readonly string[];
  initialIndex?: number;
  onClose: () => void;
};

/**
 * Trình xem ảnh toàn màn hình, dùng chung F4 (biểu mẫu, Xem trước), F8, F11 (photo-viewer.md).
 * Vuốt ngang chuyển ảnh; chụm để phóng tới 4 lần; chạm đúp phóng 2 lần hoặc thu về; kéo khi đã phóng;
 * chạm nền ẩn/hiện nút đóng và bộ đếm. Không có nút xóa/sửa. Ứng dụng khóa dọc nên không xử lý xoay ngang.
 * Phóng/kéo chạy trên luồng giao diện (Reanimated + Gesture Handler). Giảm chuyển động: chỉ mờ dần.
 *
 * Chưa làm (ghi nhận): vuốt xuống để đóng có thu nhỏ theo ngón tay; hoạt ảnh chia sẻ hình từ ảnh thu nhỏ.
 */
export function PhotoViewer({ visible, uris, initialIndex = 0, onClose }: Props) {
  // Chỉ gắn khi đang mở: mỗi lần mở lấy lại ảnh đầu, nút đóng hiện, chưa phóng.
  if (!visible || uris.length === 0) return null;
  return <ViewerContent uris={uris} initialIndex={initialIndex} onClose={onClose} />;
}

function ViewerContent({ uris, initialIndex, onClose }: Omit<Props, 'visible'> & { initialIndex: number }) {
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const c = theme.color;
  const total = uris.length;
  const startIndex = Math.min(Math.max(initialIndex, 0), total - 1);
  const [index, setIndex] = useState(startIndex);
  const [chrome, setChrome] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const listRef = useRef<FlatList<string>>(null);

  const toggleChrome = useCallback(() => setChrome((v) => !v), []);

  const onMomentumEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
    },
    [width],
  );

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next >= total) return;
      listRef.current?.scrollToIndex({ index: next, animated: !reduce });
      setIndex(next);
    },
    [total, reduce],
  );

  const renderItem = useCallback(
    ({ item, index: i }: ListRenderItemInfo<string>) => (
      <ZoomableImage
        uri={item}
        width={width}
        height={height}
        label={vi.photoViewer.pageA11y(i + 1, total)}
        onZoomedChange={setZoomed}
        onTap={toggleChrome}
      />
    ),
    [width, height, total, toggleChrome],
  );

  const getItemLayout = useCallback(
    (_: unknown, i: number) => ({ length: width, offset: width * i, index: i }),
    [width],
  );

  const a11yActions = useMemo(
    () => [
      { name: 'increment', label: vi.photoViewer.next },
      { name: 'decrement', label: vi.photoViewer.previous },
    ],
    [],
  );
  const onA11yAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') goTo(index + 1);
    if (e.nativeEvent.actionName === 'decrement') goTo(index - 1);
  };

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait']}
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View
          entering={FadeIn.duration(reduce ? motion.fast : 250)}
          exiting={FadeOut.duration(motion.base)}
          accessibilityViewIsModal
          style={[styles.fill, { backgroundColor: c.bg.photo }]}>
          <FlatList
            ref={listRef}
            data={uris as string[]}
            keyExtractor={(uri, i) => `${i}:${uri}`}
            renderItem={renderItem}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={startIndex}
            getItemLayout={getItemLayout}
            onMomentumScrollEnd={onMomentumEnd}
            windowSize={3}
            extraData={width}
          />

          {chrome ? (
            <Animated.View
              entering={FadeIn.duration(motion.fast)}
              exiting={FadeOut.duration(motion.fast)}
              pointerEvents="box-none"
              style={[styles.chrome, { paddingTop: insets.top + space[2] }]}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={vi.common.close}
                onPress={onClose}
                style={[styles.close, { backgroundColor: c.bg.scrim }]}>
                <Ionicons name="close" size={24} color={c.text.primary} importantForAccessibility="no" />
              </PressableScale>
              {total > 1 ? (
                <View style={[styles.counter, { backgroundColor: c.bg.scrim }]}>
                  <AppText variant="label" importantForAccessibility="no">
                    {vi.photoViewer.counter(index + 1, total)}
                  </AppText>
                </View>
              ) : null}
            </Animated.View>
          ) : null}

          {chrome && total > 1 ? (
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={vi.photoViewer.pageA11y(index + 1, total)}
              accessibilityActions={a11yActions}
              onAccessibilityAction={onA11yAction}
              style={[styles.dots, { bottom: insets.bottom + space[6] }]}>
              {uris.map((uri, i) => (
                <View
                  key={`${i}:${uri}`}
                  style={[
                    styles.dot,
                    { backgroundColor: i === index ? c.accent.main : c.border.strong },
                    i === index && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          ) : null}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

type ZoomProps = {
  uri: string;
  width: number;
  height: number;
  label: string;
  onZoomedChange: (zoomed: boolean) => void;
  onTap: () => void;
};

function ZoomableImage({ uri, width, height, label, onZoomedChange, onTap }: ZoomProps) {
  const theme = useTheme();
  const c = theme.color;
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [zoomed, setZoomedState] = useState(false);
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const setZoomed = useCallback(
    (z: boolean) => {
      setZoomedState(z);
      onZoomedChange(z);
    },
    [onZoomedChange],
  );

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      scale.set(Math.min(MAX_ZOOM, Math.max(0.8, scale.get() * e.scaleChange)));
    },
    onDeactivate: () => {
      if (scale.get() <= 1.02) {
        scale.set(withTiming(1, { duration: motion.base }));
        tx.set(withTiming(0, { duration: motion.base }));
        ty.set(withTiming(0, { duration: motion.base }));
        scheduleOnRN(setZoomed, false);
      } else {
        scheduleOnRN(setZoomed, true);
      }
    },
  });

  // Kéo chỉ bật khi đã phóng, để không tranh với vuốt ngang chuyển ảnh.
  const pan = usePanGesture({
    enabled: zoomed,
    onUpdate: (e) => {
      const limitX = (width * (scale.get() - 1)) / 2;
      const limitY = (height * (scale.get() - 1)) / 2;
      tx.set(Math.min(limitX, Math.max(-limitX, tx.get() + e.changeX)));
      ty.set(Math.min(limitY, Math.max(-limitY, ty.get() + e.changeY)));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      const zoomIn = scale.get() <= 1.02;
      scale.set(withTiming(zoomIn ? DOUBLE_TAP_ZOOM : 1, { duration: motion.base }));
      if (!zoomIn) {
        tx.set(withTiming(0, { duration: motion.base }));
        ty.set(withTiming(0, { duration: motion.base }));
      }
      scheduleOnRN(setZoomed, zoomIn);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }],
  }));

  return (
    <View style={{ width, height }}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.fill, style]}>
          <Pressable
            accessible
            accessibilityRole="image"
            accessibilityLabel={label}
            onPress={onTap}
            style={styles.center}>
            {failed ? (
              <View style={styles.errorBox}>
                <Ionicons name="image-outline" size={48} color={c.text.muted} importantForAccessibility="no" />
                <AppText variant="body" color="secondary">
                  {vi.photoViewer.loadError}
                </AppText>
              </View>
            ) : (
              <Image
                source={{ uri }}
                contentFit="contain"
                style={{ width, height }}
                onLoad={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setFailed(true);
                }}
              />
            )}
          </Pressable>
        </Animated.View>
      </GestureDetector>
      {loading && !failed ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
          <ActivityIndicator color={c.accent.main} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorBox: { alignItems: 'center', gap: space[3] },
  chrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: { width: minTouch, height: minTouch, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  counter: { paddingHorizontal: space[3], height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space[2],
    padding: space[2],
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
});
