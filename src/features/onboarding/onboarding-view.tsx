import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  type SharedValue,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { vi } from '@/i18n/vi';
import { maxContentWidth, motion, space, useTheme } from '@/theme';
import {
  IllustrationDevice,
  IllustrationLock,
  IllustrationTypes,
  IllustrationWhat,
} from './onboarding-illustrations';
import { pageIndexFromOffset } from './page-index';

const ILLUSTRATIONS = [IllustrationWhat, IllustrationTypes, IllustrationLock, IllustrationDevice] as const;
const PAGE_COUNT = ILLUSTRATIONS.length;
/** Hình minh họa dịch chậm hơn chữ khoảng 20% (thị sai). */
const PARALLAX = 0.2;

type Props = {
  /** Chạm "Bắt đầu" ở trang cuối. Lưu cờ và điều hướng do nơi gọi lo; có thể trả Promise. */
  onFinish: () => void | Promise<void>;
  /** Chạm "Bỏ qua" (có ở mọi trang). Cùng hành vi với onFinish ở nơi gọi. */
  onSkip: () => void | Promise<void>;
};

/**
 * Giới thiệu ban đầu F13 (onboarding.md): 4 trang vuốt ngang, chấm chỉ báo, "Bỏ qua" / "Tiếp" / "Bắt đầu".
 * Chỉ trình bày: không biết gì về cờ "đã xem" hay điều hướng. Giảm chuyển động: không thị sai, không nảy,
 * trang mờ chéo thay vì trượt theo hình.
 */
export function OnboardingView({ onFinish, onSkip }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const pageWidth = windowWidth;
  // Màn nhỏ (cao dưới 700 pt): hình co lại để không đẩy nút ra ngoài.
  const illustrationSize = Math.round(Math.min(240, Math.max(130, windowHeight * 0.27)));

  const scrollRef = useAnimatedRef<ScrollView>();
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });

  const goTo = useCallback(
    (next: number, animated: boolean) => {
      indexRef.current = next;
      setIndex(next);
      scrollRef.current?.scrollTo({ x: next * pageWidth, animated });
    },
    [pageWidth, scrollRef],
  );

  const onMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = pageIndexFromOffset(e.nativeEvent.contentOffset.x, pageWidth, PAGE_COUNT);
      indexRef.current = next;
      setIndex(next);
    },
    [pageWidth],
  );

  // Đọc lại tiêu đề trang mới cho trình đọc màn hình (không đọc ở lần hiện đầu).
  const announced = useRef(false);
  useEffect(() => {
    if (!announced.current) {
      announced.current = true;
      return;
    }
    const page = vi.onboarding.pages[index];
    AccessibilityInfo.announceForAccessibility(vi.onboarding.pageLabel(index + 1, PAGE_COUNT, page.title));
  }, [index]);

  // Phím quay lại Android: trang 2 đến 4 về trang trước; trang 1 để hệ thống thoát ứng dụng.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (indexRef.current > 0) {
        goTo(indexRef.current - 1, !reduce);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [goTo, reduce]);

  const submit = useCallback((action: () => void | Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const release = () => {
      busyRef.current = false;
      setBusy(false);
    };
    try {
      const result = action();
      if (result instanceof Promise) result.then(release, release);
      else release();
    } catch {
      release();
    }
  }, []);

  const isLast = index === PAGE_COUNT - 1;
  const onPrimary = () => {
    if (busy) return;
    if (isLast) submit(onFinish);
    else goTo(index + 1, !reduce);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Button
          variant="text"
          label={vi.onboarding.skip}
          accessibilityLabel={vi.onboarding.skipA11y}
          disabled={busy}
          onPress={() => submit(onSkip)}
        />
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={!reduce}
        overScrollMode={reduce ? 'never' : 'auto'}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumEnd}
        testID="onboarding-pager"
        style={styles.pager}>
        {vi.onboarding.pages.map((page, i) => (
          <Page
            key={page.title}
            i={i}
            width={pageWidth}
            scrollX={scrollX}
            reduce={reduce}
            active={i === index}
            title={page.title}
            description={page.description}
            illustrationA11y={page.illustrationA11y}
            illustrationSize={illustrationSize}
          />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[4]) + space[2] }]}>
        <PageDots index={index} scrollX={scrollX} width={pageWidth} reduce={reduce} />
        <View style={styles.cta}>
          <Animated.View
            key={isLast ? 'start' : 'next'}
            entering={FadeIn.duration(motion.fast)}
            exiting={FadeOut.duration(motion.fast)}>
            <Button label={isLast ? vi.onboarding.start : vi.onboarding.next} disabled={busy} onPress={onPrimary} />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

type PageProps = {
  i: number;
  width: number;
  scrollX: SharedValue<number>;
  reduce: boolean;
  active: boolean;
  title: string;
  description: string;
  illustrationA11y: string;
  illustrationSize: number;
};

const Page = memo(function Page({
  i,
  width,
  scrollX,
  reduce,
  active,
  title,
  description,
  illustrationA11y,
  illustrationSize,
}: PageProps) {
  const Illustration = ILLUSTRATIONS[i];

  const art = useAnimatedStyle(() => {
    if (reduce) return {};
    const dx = interpolate(
      scrollX.get(),
      [(i - 1) * width, i * width, (i + 1) * width],
      [-PARALLAX * width, 0, PARALLAX * width],
      Extrapolation.CLAMP,
    );
    return { transform: [{ translateX: dx }] };
  });

  // Giảm chuyển động: nội dung trang mờ chéo theo vị trí cuộn.
  const fade = useAnimatedStyle(() => {
    if (!reduce) return {};
    return {
      opacity: interpolate(
        scrollX.get(),
        [(i - 0.5) * width, i * width, (i + 0.5) * width],
        [0, 1, 0],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <Animated.View
      style={[{ width }, fade]}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
      <View style={styles.page}>
        <Animated.View
          accessible
          accessibilityRole="image"
          accessibilityLabel={illustrationA11y}
          style={[styles.art, art]}>
          <Illustration size={illustrationSize} />
        </Animated.View>
        <ScrollView
          style={styles.textScroll}
          contentContainerStyle={styles.textContent}
          showsVerticalScrollIndicator={false}>
          <AppText
            variant="title"
            accessibilityRole="header"
            accessibilityLabel={vi.onboarding.pageLabel(i + 1, PAGE_COUNT, title)}
            style={styles.center}>
            {title}
          </AppText>
          <AppText variant="bodyLg" color="secondary" style={styles.center}>
            {description}
          </AppText>
        </ScrollView>
      </View>
    </Animated.View>
  );
});

function PageDots({
  index,
  scrollX,
  width,
  reduce,
}: {
  index: number;
  scrollX: SharedValue<number>;
  width: number;
  reduce: boolean;
}) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={styles.dots}>
      {vi.onboarding.pages.map((page, i) => (
        <Dot key={page.title} i={i} active={i === index} scrollX={scrollX} width={width} reduce={reduce} />
      ))}
    </View>
  );
}

function Dot({
  i,
  active,
  scrollX,
  width,
  reduce,
}: {
  i: number;
  active: boolean;
  scrollX: SharedValue<number>;
  width: number;
  reduce: boolean;
}) {
  const c = useTheme().color;
  // Giãn bằng scaleX (không làm động width). Giảm chuyển động: chuyển tức thì theo trang hiện tại.
  const style = useAnimatedStyle(() => {
    if (reduce) return { transform: [{ scaleX: active ? DOT_ACTIVE_SCALE : 1 }] };
    return {
      transform: [
        {
          scaleX: interpolate(
            scrollX.get(),
            [(i - 1) * width, i * width, (i + 1) * width],
            [1, DOT_ACTIVE_SCALE, 1],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.dot, { backgroundColor: active ? c.accent.main : c.border.strong }, style]}
    />
  );
}

const DOT = 8;
const DOT_ACTIVE_SCALE = 3;

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { alignItems: 'flex-end', paddingHorizontal: space[4], minHeight: 52, justifyContent: 'center' },
  pager: { flex: 1 },
  page: { flex: 1, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space[6] },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space[2] },
  textScroll: { flex: 1 },
  textContent: { flexGrow: 1, justifyContent: 'flex-start', gap: space[3], paddingTop: space[4], paddingBottom: space[2] },
  center: { textAlign: 'center' },
  footer: { paddingHorizontal: space[6], gap: space[5], alignItems: 'center' },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[4], height: DOT + space[2] },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  cta: { width: '100%', maxWidth: maxContentWidth },
});
