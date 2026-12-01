import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ErrorState } from '@/components/error-state';
import { PhotoThumb } from '@/components/photo-thumb';
import { PhotoViewer } from '@/components/photo-viewer';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Toast } from '@/components/toast';
import { TypeIcon } from '@/components/type-icon';
import type { CapsuleType, EpochMs, Rating } from '@/domain/capsule';
import { formatDateOnly } from '@/domain/format-date';
import { vi } from '@/i18n/vi';
import { capsuleTypeMeta, maxContentWidth, maxFontScale, motion, radius, space, useTheme } from '@/theme';
import { waitedDays } from '../open/waited';
import { RATINGS } from '../reflect/reflection-model';
import { type ArchiveAnswer, type DetailAnswer, detailAnswer } from './archive-model';

const MAX_PHOTOS = 3;
const STAGGER_MS = 60;

/** Dữ liệu hiển thị của hộp `opened` (agent-react ghép từ `Capsule`; `photoUris` là đường dẫn tệp đầy đủ, đã sắp theo vị trí). */
export type CapsuleDetailContent = {
  type: CapsuleType;
  content: string;
  createdAt: EpochMs;
  openedAt: EpochMs;
  photoUris: readonly string[];
  /** Câu hỏi người dùng đã đặt lúc tạo; Kỷ niệm là null. */
  reflectionQuestion: string | null;
  /** Có/Không, điểm 1-5; null khi thiếu (E9, dữ liệu cũ) hoặc Kỷ niệm. */
  reflectionAnswer: ArchiveAnswer;
};

export type CapsuleDetailStatus = 'loading' | 'error' | 'ready';

type Props = {
  status: CapsuleDetailStatus;
  /** Bắt buộc khi `status === 'ready'`. Chỉ truyền hộp `opened`. */
  capsule: CapsuleDetailContent | null;
  /**
   * `list`: vào từ danh sách, nội dung hiện tức thì (mặc định).
   * `celebration`: vào sau hiệu ứng hoặc thông báo, nội dung hiện lần lượt trễ 60 ms mỗi khối, câu trả lời mờ vào sau cùng.
   */
  entrance?: 'list' | 'celebration';
  onBack: () => void;
  /** "Xóa hộp": mở hộp thoại xác nhận (F12). Không truyền thì ẩn nút (F11 chưa có xóa). */
  onDelete?: () => void;
  /** "Thử lại" ở lỗi đọc dữ liệu (mặc định như nút quay lại). */
  onRetryLoad?: () => void;
  /** Thông báo ngắn (vd. "Không xóa được, hãy thử lại"); đổi `nonce` để hiện lại cùng câu. */
  notice?: { text: string; nonce: number } | null;
  onDismissNotice?: () => void;
};

/**
 * F11: màn Chi tiết hộp đã mở (capsule-detail.md), thành phần trình bày thuần. Chỉ xem: không có điều khiển sửa
 * câu trả lời (AC 11.7). Không đọc dữ liệu, không điều hướng.
 */
export function CapsuleDetailView({ status, capsule, entrance = 'list', onBack, onDelete, onRetryLoad, notice = null, onDismissNotice }: Props) {
  const theme = useTheme();
  let body: ReactNode;
  if (status === 'error') {
    body = (
      <View style={styles.center}>
        <ErrorState
          title={vi.detail.loadError}
          message={vi.detail.loadErrorMessage}
          retryLabel={vi.archive.retry}
          onRetry={onRetryLoad ?? onBack}
        />
      </View>
    );
  } else if (status === 'loading' || !capsule) {
    body = <DetailSkeleton />;
  } else {
    body = <DetailContent capsule={capsule} entrance={entrance} onDelete={onDelete} />;
  }
  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader variant="back" title={vi.detail.title} onBack={onBack} />
      {body}
      <Toast message={notice?.text ?? null} nonce={notice?.nonce} onDismiss={onDismissNotice ?? (() => {})} />
    </View>
  );
}

function DetailSkeleton() {
  const { width } = useWindowDimensions();
  const w = Math.min(width, maxContentWidth) - space[5] * 2;
  return (
    <View
      testID="detail-loading"
      accessible
      accessibilityLabel={vi.detail.loading}
      accessibilityState={{ busy: true }}
      style={styles.skeletons}>
      <Skeleton width={w} height={96} />
      <Skeleton width={w} height={120} />
      <Skeleton width={w} height={96} />
    </View>
  );
}

type ContentProps = { capsule: CapsuleDetailContent; entrance: 'list' | 'celebration'; onDelete?: () => void };

function DetailContent({ capsule, entrance, onDelete }: ContentProps) {
  const theme = useTheme();
  const c = theme.color;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const label = capsuleTypeMeta[capsule.type].label;
  const created = vi.openCapsule.createdOn(formatDateOnly(capsule.createdAt));
  const opened = vi.detail.openedOn(formatDateOnly(capsule.openedAt));
  // GĐ-CD2: "Đã chờ" tính từ ngày tạo đến ngày mở.
  const days = waitedDays(capsule.createdAt, capsule.openedAt);
  const waited = days >= 1 ? vi.openCapsule.waitedDays(days) : vi.openCapsule.waitedLessThanDay;
  const photos = capsule.photoUris.slice(0, MAX_PHOTOS);
  const answer = detailAnswer(capsule.type, capsule.reflectionAnswer);
  const question = capsule.reflectionQuestion?.trim() ? capsule.reflectionQuestion : defaultQuestion(capsule.type);
  // Thẻ có đệm space[5] hai bên trong vùng nội dung đã trừ lề space[5].
  const thumbSize = Math.floor(
    (Math.min(width, maxContentWidth) - space[5] * 4 - space[3] * (MAX_PHOTOS - 1)) / MAX_PHOTOS,
  );
  const fromCelebration = entrance === 'celebration';
  const card = [styles.card, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }];

  return (
    <>
      <ScrollView
        testID="detail-scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 0) + space[8] }]}>
        <Reveal index={0} on={fromCelebration}>
          <View
            testID="detail-header"
            accessible
            accessibilityLabel={vi.detail.summaryA11y(label, created, opened, waited)}
            style={card}>
            <View style={styles.typeRow}>
              <TypeIcon type={capsule.type} size={48} />
              <AppText variant="heading" style={styles.flex}>
                {vi.archive.boxLabel(label)}
              </AppText>
            </View>
            <View style={styles.dates}>
              <AppText variant="label" color="secondary">
                {created}
              </AppText>
              <AppText variant="label" color="secondary">
                {opened}
              </AppText>
              <AppText variant="label" color={days >= 1 ? 'accent' : 'secondary'}>
                {waited}
              </AppText>
            </View>
          </View>
        </Reveal>

        <Reveal index={1} on={fromCelebration}>
          <View style={card}>
            <AppText variant="label" color="secondary" accessibilityRole="header">
              {vi.detail.contentLabel}
            </AppText>
            <AppText variant="bodyLg" selectable testID="detail-content">
              {capsule.content}
            </AppText>
          </View>
        </Reveal>

        {photos.length > 0 ? (
          <Reveal index={2} on={fromCelebration}>
            <View testID="detail-photos" style={card}>
              <AppText variant="label" color="secondary" accessibilityRole="header">
                {vi.detail.photosLabel}
              </AppText>
              <View style={styles.photoRow}>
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
            </View>
          </Reveal>
        ) : null}

        {answer ? (
          <Reveal index={3} on={fromCelebration}>
            <View testID="detail-reflection" style={card}>
              <AppText variant="label" color="secondary" accessibilityRole="header">
                {vi.detail.reflectionLabel}
              </AppText>
              {/* Chỉ xem: một khối đọc như một câu, không gắn vai trò nút/điều khiển (AC 11.7). */}
              <View
                accessible
                accessibilityLabel={vi.detail.reflectionA11y(question, answer.spoken)}
                style={styles.reflectionBody}>
                <AppText variant="bodyStrong" importantForAccessibility="no" testID="detail-question">
                  {question}
                </AppText>
                <Animated.View
                  entering={fromCelebration ? FadeIn.delay(4 * STAGGER_MS).duration(motion.base) : undefined}
                 >
                  <AnswerDisplay type={capsule.type} answer={answer} />
                </Animated.View>
              </View>
            </View>
          </Reveal>
        ) : null}

        {/* Tách xa nội dung để tránh chạm nhầm (GĐ-CD1). */}
        {onDelete ? (
          <View style={styles.deleteWrap}>
            <Button
              variant="danger"
              icon="trash-outline"
              label={vi.detail.delete}
              accessibilityLabel={vi.detail.deleteA11y}
              onPress={onDelete}
            />
          </View>
        ) : null}
      </ScrollView>

      <PhotoViewer
        visible={viewerIndex !== null}
        uris={photos}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
    </>
  );
}

function defaultQuestion(type: CapsuleType): string {
  return type === 'decision' ? vi.reflection.defaultQuestionRating : vi.reflection.defaultQuestion;
}

function AnswerDisplay({ type, answer }: { type: CapsuleType; answer: DetailAnswer }) {
  const theme = useTheme();
  const c = theme.color;
  const color = c.type[type].main;
  if (answer.kind === 'stars') {
    return (
      <View style={styles.starsWrap} testID="detail-answer">
        <View style={styles.starsRow}>
          {RATINGS.map((n: Rating) => (
            <Ionicons
              key={n}
              name={n <= answer.value ? 'star' : 'star-outline'}
              size={28}
              color={n <= answer.value ? color : c.text.muted}
              importantForAccessibility="no"
            />
          ))}
        </View>
        <AppText variant="label" style={{ color }}>
          {answer.text}
        </AppText>
      </View>
    );
  }
  if (answer.kind === 'none') {
    return (
      <AppText variant="body" color="muted" testID="detail-answer">
        {answer.text}
      </AppText>
    );
  }
  return (
    <View style={[styles.pill, { backgroundColor: c.type[type].soft }]} testID="detail-answer">
      <Ionicons
        name={answer.value ? 'checkmark-circle' : 'close-circle'}
        size={20}
        color={color}
        importantForAccessibility="no"
      />
      <AppText variant="bodyStrong" maxFontSizeMultiplier={maxFontScale} style={{ color }}>
        {answer.text}
      </AppText>
    </View>
  );
}

/** Khối hiện lần lượt khi vào sau hiệu ứng: mờ dần + trượt lên 8 pt, trễ 60 ms mỗi khối. `on` tắt thì hiện tức thì. */
function Reveal({ index, on, children }: { index: number; on: boolean; children: ReactNode }) {
  return (
    <Animated.View
      entering={
        on
          ? FadeInDown.duration(motion.base)
              .delay(index * STAGGER_MS)
              .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })
          : undefined
      }>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', paddingBottom: space[12] },
  skeletons: { alignItems: 'center', gap: space[4], paddingTop: space[2] },
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
    gap: space[4],
  },
  card: { borderRadius: radius.card, borderWidth: 1, padding: space[5], gap: space[3] },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  dates: { gap: space[1] },
  photoRow: { flexDirection: 'row', gap: space[3] },
  reflectionBody: { gap: space[3] },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    borderRadius: radius.full,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
  },
  starsWrap: { gap: space[2] },
  starsRow: { flexDirection: 'row', gap: space[2] },
  deleteWrap: { marginTop: space[6] },
});
