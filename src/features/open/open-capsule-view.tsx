import { type ReactNode, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { ErrorState } from '@/components/error-state';
import { PhotoThumb } from '@/components/photo-thumb';
import { PhotoViewer } from '@/components/photo-viewer';
import { PressableScale } from '@/components/pressable-scale';
import { TypeIcon } from '@/components/type-icon';
import type { CapsuleType, EpochMs } from '@/domain/capsule';
import { formatDateOnly } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { nowMs } from '@/lib/clock';
import { capsuleTypeMeta, maxContentWidth, minTouch, motion, radius, space, useTheme } from '@/theme';
import { OpenIntro } from './open-intro';
import { waitedDays } from './waited';

const MAX_PHOTOS = 3;
const STAGGER_MS = 80;
// Chạm "Tiếp tục" nhanh nhiều lần: bỏ qua các lần chạm trong khoảng này (vô hiệu ngay sau lần đầu).
const CONTINUE_GUARD_MS = 800;

/** Dữ liệu hiển thị của hộp `ready` (agent-react ghép từ `Capsule`; `photoUris` là đường dẫn tệp đầy đủ, đã sắp theo vị trí). */
export type OpenCapsuleContent = {
  type: CapsuleType;
  content: string;
  createdAt: EpochMs;
  photoUris: readonly string[];
};

export type OpenCapsuleStatus = 'loading' | 'error' | 'ready';
/** `saving`: đang ghi nhận mở hộp (Kỷ niệm), nút vô hiệu kèm vòng quay. `error`: hiện "Không lưu được" + "Thử lại". */
export type ContinueState = 'idle' | 'saving' | 'error';

type Props = {
  status: OpenCapsuleStatus;
  /** Bắt buộc khi `status === 'ready'`. Chỉ truyền cho hộp `ready`; hộp `locked` không bao giờ được đưa vào đây. */
  capsule: OpenCapsuleContent | null;
  /** Mốc "bây giờ" để tính "Đã chờ X ngày"; mặc định lấy một lần lúc dựng. */
  now?: EpochMs;
  /** Vào thẳng phần nội dung, không chạy hoạt ảnh. */
  startAtContent?: boolean;
  continueState?: ContinueState;
  /** Nút quay lại (và phím quay lại do route xử lý): về Màn hình Chính, không ghi gì. */
  onBack: () => void;
  /** "Tiếp tục" (và "Thử lại" ở lỗi ghi nhận). Loại có câu hỏi: sang tự đánh giá; Kỷ niệm: ghi nhận `opened` rồi sang hiệu ứng. */
  onContinue: () => void;
  /** "Thử lại" ở trạng thái lỗi đọc dữ liệu. */
  onRetryLoad?: () => void;
  /** Người dùng chạm bỏ qua hoạt ảnh. */
  onSkipAnimation?: () => void;
  /** Hoạt ảnh kết thúc (chạy hết hoặc bị bỏ qua). */
  onAnimationEnd?: () => void;
};

/**
 * F8: màn Mở hộp (open-capsule.md), thành phần trình bày thuần. Gồm trạng thái đang đọc, lỗi đọc, hoạt ảnh mở hộp
 * (giai đoạn 1) và nội dung (giai đoạn 2). Không đọc dữ liệu, không điều hướng; mọi thao tác ra ngoài qua callback.
 */
export function OpenCapsuleView({
  status,
  capsule,
  now,
  startAtContent = false,
  continueState = 'idle',
  onBack,
  onContinue,
  onRetryLoad,
  onSkipAnimation,
  onAnimationEnd,
}: Props) {
  const theme = useTheme();
  const [phase, setPhase] = useState<'intro' | 'content'>(startAtContent ? 'content' : 'intro');

  const handleIntroFinish = useCallback(() => {
    setPhase('content');
    onAnimationEnd?.();
  }, [onAnimationEnd]);

  let body: ReactNode;
  if (status === 'error') {
    body = (
      <Frame onBack={onBack}>
        <View style={styles.fill}>
          <View style={styles.centerFill}>
            <ErrorState
              title={vi.openCapsule.loadError}
              message={vi.openCapsule.loadErrorMessage}
              retryLabel={vi.openCapsule.retry}
              onRetry={onRetryLoad ?? onBack}
            />
          </View>
        </View>
      </Frame>
    );
  } else if (status === 'loading' || !capsule) {
    body = (
      <View style={styles.centerFill} testID="open-loading">
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={vi.openCapsule.loadingA11y} accessibilityState={{ busy: true }}>
          <ActivityIndicator color={theme.color.accent.main} />
        </View>
      </View>
    );
  } else if (phase === 'intro') {
    body = <OpenIntro type={capsule.type} onFinish={handleIntroFinish} onSkip={onSkipAnimation} />;
  } else {
    body = (
      <Animated.View
        entering={FadeIn.duration(motion.slow).reduceMotion(ReduceMotion.Never)}
        exiting={FadeOut.duration(motion.base)}
        style={styles.fill}>
        <ContentPhase
          capsule={capsule}
          now={now}
          continueState={continueState}
          onBack={onBack}
          onContinue={onContinue}
        />
      </Animated.View>
    );
  }

  return <View style={[styles.fill, { backgroundColor: theme.color.bg.base }]}>{body}</View>;
}

function Frame({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onBack={onBack} />
      </View>
      {children}
    </View>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  return (
    <PressableScale
      testID="open-back"
      accessibilityRole="button"
      accessibilityLabel={vi.common.back}
      onPress={onBack}
      style={[styles.back, { backgroundColor: theme.color.bg.surface }]}>
      <Ionicons name="arrow-back" size={24} color={theme.color.text.primary} importantForAccessibility="no" />
    </PressableScale>
  );
}

type ContentProps = {
  capsule: OpenCapsuleContent;
  now?: EpochMs;
  continueState: ContinueState;
  onBack: () => void;
  onContinue: () => void;
};

function ContentPhase({ capsule, now, continueState, onBack, onContinue }: ContentProps) {
  const theme = useTheme();
  const c = theme.color;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [mountedAt] = useState(() => nowMs());
  const lastContinue = useRef(0);

  const label = capsuleTypeMeta[capsule.type].label;
  const created = vi.openCapsule.createdOn(formatDateOnly(capsule.createdAt));
  const days = waitedDays(capsule.createdAt, now ?? mountedAt);
  const waited = days >= 1 ? vi.openCapsule.waitedDays(days) : vi.openCapsule.waitedLessThanDay;
  const photos = capsule.photoUris.slice(0, MAX_PHOTOS);
  const thumbSize = Math.floor((Math.min(width, maxContentWidth) - space[5] * 2 - space[3] * (MAX_PHOTOS - 1)) / MAX_PHOTOS);

  const press = () => {
    const t = Date.now();
    if (t - lastContinue.current < CONTINUE_GUARD_MS) return;
    lastContinue.current = t;
    onContinue();
  };
  // "Thử lại" là thao tác có chủ ý sau lỗi: không bị chặn bởi khoảng chống chạm đúp.
  const retry = () => {
    lastContinue.current = Date.now();
    onContinue();
  };

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onBack={onBack} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Reveal index={0}>
          <View
            accessible
            accessibilityLabel={vi.openCapsule.summaryA11y(label, created, waited)}
            style={styles.typeRow}>
            <TypeIcon type={capsule.type} size={48} />
            <AppText variant="heading" style={styles.flex} importantForAccessibility="no">
              {vi.preview.typeLabel(label)}
            </AppText>
          </View>
          <AppText variant="label" color="secondary" style={styles.meta} importantForAccessibility="no">
            {created}
            {'  •  '}
            {days >= 1 ? (
              <>
                {waited.split(String(days))[0]}
                <AppText variant="label" color="accent">
                  {String(days)}
                </AppText>
                {waited.split(String(days))[1]}
              </>
            ) : (
              waited
            )}
          </AppText>
        </Reveal>

        <Reveal index={1}>
          <View style={[styles.card, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }]}>
            <AppText variant="bodyLg" selectable testID="open-content">
              {capsule.content}
            </AppText>
          </View>
        </Reveal>

        {photos.length > 0 ? (
          <Reveal index={2}>
            <View style={styles.photoRow} testID="open-photos">
              {photos.map((uri, i) => (
                <PhotoThumb
                  key={`${i}:${uri}`}
                  uri={uri}
                  index={i + 1}
                  total={photos.length}
                  size={thumbSize}
                  onPress={() => setViewerIndex(i)}
                />
              ))}
            </View>
          </Reveal>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: c.border.subtle, paddingBottom: Math.max(insets.bottom, space[4]) }]}>
        {continueState === 'error' ? (
          <Banner
            tone="error"
            message={vi.openCapsule.saveError}
            actionLabel={vi.openCapsule.retry}
            onAction={retry}
            testID="open-save-error"
          />
        ) : null}
        <Button
          label={vi.openCapsule.continue}
          onPress={press}
          loading={continueState === 'saving'}
        />
      </View>

      <PhotoViewer
        visible={viewerIndex !== null}
        uris={photos}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

/** Khối nội dung hiện lần lượt: mờ dần + trượt lên 8 pt, trễ 80 ms mỗi khối (giảm chuyển động: chỉ hiện). */
function Reveal({ index, children }: { index: number; children: ReactNode }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.base)
        .delay(index * STAGGER_MS)
        .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })}
      style={styles.block}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingVertical: space[2],
  },
  back: {
    width: minTouch,
    height: minTouch,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[6],
    gap: space[5],
  },
  block: { gap: space[2] },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  meta: { paddingLeft: space[1] },
  card: { borderRadius: radius.card, borderWidth: 1, padding: space[5] },
  photoRow: { flexDirection: 'row', gap: space[3] },
  footer: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[3],
    gap: space[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
