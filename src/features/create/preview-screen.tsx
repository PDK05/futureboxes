import { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PhotoThumb } from '@/components/photo-thumb';
import { PhotoViewer } from '@/components/photo-viewer';
import { ScreenHeader } from '@/components/screen-header';
import { TypeIcon } from '@/components/type-icon';
import { hasReflection } from '@/domain/capsule';
import { formatUnlockDateTime } from '@/domain/format-date';
import { formatOpensIn } from '@/domain/unlock-presets';
import { MAX_PHOTOS, validateUnlockAt } from '@/domain/validation';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { nowMs } from '@/lib/clock';
import { capsuleTypeMeta, maxContentWidth, radius, space, useTheme } from '@/theme';
import { createSession, useCreateDraft } from './create-session';
import { findMissingPhotos } from './photo-check';
import { type LockRequest, useConfirmLock } from './use-confirm-lock';

const STACK_FONT_SCALE = 1.2;

/**
 * F4: Xem trước (preview-capsule.md). Đọc dữ liệu từ `createSession`; "Sửa" về biểu mẫu với dữ liệu nguyên vẹn;
 * "Khóa hộp" mở hộp thoại xác nhận, "Khóa" gọi `useConfirmLock()` (CHƯA NỐI, thuộc F5).
 */
export function PreviewScreen() {
  const draft = useCreateDraft();
  // Mất dữ liệu (vd. ứng dụng bị tắt rồi mở lại thẳng màn này): về chọn loại, không lưu nháp (AC 4.9).
  if (draft.type === null || draft.unlockAt === null) return <Redirect href="/create/type" />;
  return <Preview type={draft.type} unlockAt={draft.unlockAt} />;
}

function Preview({ type, unlockAt }: { type: NonNullable<ReturnType<typeof useCreateDraft>['type']>; unlockAt: number }) {
  const theme = useTheme();
  const c = theme.color;
  const insets = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const draft = useCreateDraft();
  const confirmLock = useConfirmLock();
  const [lockOpen, setLockOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  // Mốc "bây giờ" lúc mở màn hình để dòng "mở sau X ngày" không đổi khi vẽ lại.
  const [openedAt] = useState(() => Date.now());

  const label = capsuleTypeMeta[type].label;
  const when = formatUnlockDateTime(unlockAt);
  const withQuestion = hasReflection(type);
  const stacked = fontScale >= STACK_FONT_SCALE;
  const photoUris = draft.photos.map((p) => p.uri);
  const thumbSize = Math.floor((Math.min(width, maxContentWidth) - space[5] * 2 - space[3] * (MAX_PHOTOS - 1)) / MAX_PHOTOS);

  const edit = () => {
    createSession.clearLockError();
    router.back();
  };

  /**
   * Kiểm tra lại trước khi cho khóa (E9): thời điểm mở có thể đã thành quá khứ, ảnh tạm có thể đã bị dọn.
   * Không hợp lệ thì đánh dấu vào phiên và về biểu mẫu để báo lỗi tại đúng trường. Trả true nếu còn hợp lệ.
   */
  const verify = useCallback((): boolean => {
    if (validateUnlockAt(unlockAt, nowMs()) !== null) {
      createSession.flagUnlockExpired();
      router.back();
      return false;
    }
    const missing = findMissingPhotos(createSession.get().photos);
    if (missing.length > 0) {
      createSession.flagMissingPhotos(missing);
      router.back();
      return false;
    }
    return true;
  }, [unlockAt]);

  // Kiểm tra mỗi lần quay lại từ nền (và lại một lần nữa khi bấm "Khóa").
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') verify();
    });
    return () => sub.remove();
  }, [verify]);

  const openLockDialog = () => {
    if (lockOpen) return; // chạm nhanh nhiều lần: chỉ một hộp thoại
    haptic.medium();
    setLockOpen(true);
  };

  const startLock = () => {
    const request: LockRequest = {
      type,
      content: draft.content,
      photos: draft.photos,
      reflectionQuestion: withQuestion ? draft.reflectionQuestion.trim() : null,
      unlockAt,
    };
    setLockOpen(false);
    void confirmLock(request);
  };

  const lock = () => {
    if (!verify()) {
      setLockOpen(false);
      return;
    }
    startLock();
  };

  // "Thử lại" ở biểu ngữ lỗi khóa: người dùng đã xác nhận trước đó nên khóa lại ngay, không hỏi lại.
  const retryLock = () => {
    if (verify()) startLock();
  };

  return (
    <View style={[styles.root, { backgroundColor: c.bg.base }]}>
      <ScreenHeader variant="back" title={vi.preview.title} onBack={edit} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {draft.lockError ? (
          <Banner
            tone="error"
            message={draft.lockError === 'photo' ? vi.lockError.photo : vi.lockError.save}
            actionLabel={vi.lockError.retry}
            onAction={retryLock}
            testID="preview-lock-error"
          />
        ) : null}
        <View style={styles.typeBlock} accessible accessibilityLabel={`${vi.preview.typeLabel(label)}. ${vi.preview.opensAt(when)}, ${formatOpensIn(unlockAt, openedAt)}`}>
          <TypeIcon type={type} size={48} />
          <View style={styles.flex}>
            <AppText variant="heading" importantForAccessibility="no">
              {vi.preview.typeLabel(label)}
            </AppText>
            <AppText variant="body" importantForAccessibility="no">
              {vi.preview.opensAt(when)}
            </AppText>
            <AppText variant="caption" color="muted" importantForAccessibility="no">
              {`(${formatOpensIn(unlockAt, openedAt)})`}
            </AppText>
          </View>
        </View>

        <Section title={vi.preview.content}>
          <View style={[styles.card, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }]}>
            <AppText variant="bodyLg" testID="preview-content">
              {draft.content}
            </AppText>
          </View>
        </Section>

        {draft.photos.length > 0 ? (
          <Section title={vi.preview.photos}>
            <View style={styles.photoRow}>
              {draft.photos.map((p, i) => (
                <PhotoThumb
                  key={p.id}
                  uri={p.uri}
                  index={i + 1}
                  total={draft.photos.length}
                  size={thumbSize}
                  onPress={() => setViewerIndex(i)}
                />
              ))}
            </View>
          </Section>
        ) : null}

        {withQuestion ? (
          <Section title={vi.preview.question}>
            <View style={[styles.card, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }, styles.questionCard]}>
              <AppText variant="bodyLg" testID="preview-question">
                {draft.reflectionQuestion.trim()}
              </AppText>
              <AppText variant="body" color="muted">
                {type === 'decision' ? vi.preview.answerRating : vi.preview.answerYesNo}
              </AppText>
            </View>
          </Section>
        ) : null}

        <Banner tone="warning" icon="lock-closed-outline" message={vi.preview.reminder(when)} testID="preview-reminder" />
      </ScrollView>

      <View
        style={[
          styles.footer,
          stacked && styles.footerStacked,
          { borderTopColor: c.border.subtle, paddingBottom: Math.max(insets.bottom, space[4]) },
        ]}>
        {stacked ? (
          <>
            <Button label={vi.preview.lock} accessibilityLabel={vi.preview.lockA11y} onPress={openLockDialog} />
            <Button variant="secondary" label={vi.preview.edit} onPress={edit} />
          </>
        ) : (
          <>
            <Button variant="secondary" label={vi.preview.edit} onPress={edit} style={styles.editButton} />
            <Button
              label={vi.preview.lock}
              accessibilityLabel={vi.preview.lockA11y}
              onPress={openLockDialog}
              style={styles.lockButton}
            />
          </>
        )}
      </View>

      <PhotoViewer
        visible={viewerIndex !== null}
        uris={photoUris}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />

      <ConfirmDialog
        visible={lockOpen}
        icon="lock-closed-outline"
        title={vi.lockDialog.title}
        message={
          <>
            {vi.lockDialog.messagePrefix}
            <AppText variant="bodyStrong" color="primary">
              {when}
            </AppText>
            {'.'}
          </>
        }
        secondary={{ label: vi.lockDialog.cancel, onPress: () => setLockOpen(false) }}
        primary={{ label: vi.lockDialog.lock, accessibilityLabel: vi.lockDialog.lockA11y, onPress: lock }}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" color="secondary" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[6],
    gap: space[6],
  },
  typeBlock: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  section: { gap: space[2] },
  card: { borderRadius: radius.card, borderWidth: 1, padding: space[4] },
  questionCard: { gap: space[2] },
  photoRow: { flexDirection: 'row', gap: space[3] },
  footer: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: space[3],
    paddingHorizontal: space[5],
    paddingTop: space[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerStacked: { flexDirection: 'column' },
  editButton: { flex: 2, paddingHorizontal: space[2] },
  lockButton: { flex: 3, paddingHorizontal: space[2] },
});
