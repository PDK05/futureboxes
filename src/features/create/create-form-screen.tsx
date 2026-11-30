import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  KeyboardAvoidingView,
  Platform,
  type LayoutChangeEvent,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePreventRemove } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PHOTO_THUMB_SIZE, PhotoThumb } from '@/components/photo-thumb';
import { PhotoViewer } from '@/components/photo-viewer';
import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { Toast } from '@/components/toast';
import { TypeChip } from '@/components/type-chip';
import { type CapsuleType, hasReflection, isCapsuleType } from '@/domain/capsule';
import { formatUnlockDateTime } from '@/domain/format-date';
import { formatOpensIn } from '@/domain/unlock-presets';
import {
  CONTENT_MAX_LENGTH,
  MAX_PHOTOS,
  type NewCapsuleErrors,
  QUESTION_MAX_LENGTH,
  hasErrors,
  validateNewCapsule,
  validateUnlockAt,
} from '@/domain/validation';
import { vi } from '@/i18n/vi';
import { nowMs } from '@/lib/clock';
import { haptic } from '@/lib/haptics';
import { capsuleTypeMeta, maxContentWidth, minTouch, radius, space, useTheme } from '@/theme';
import { createSession, isDraftDirty, useCreateDraft } from './create-session';
import { findMissingPhotos } from './photo-check';
import { UnlockTimeSheet } from './unlock-time-sheet';
import { usePhotoPicker } from './use-photo-picker';

const WARN_AT = 1900;
/** Dấu cách không ngắt dòng: giữ "mở sau 30 ngày" trên một dòng. */
const NBSP = '\u00A0';
const KEYBOARD_SCROLL_DELAY_MS = 250;

type FieldKey = 'content' | 'reflectionQuestion' | 'unlockAt';

/** Về Màn hình Chính, bỏ cả luồng tạo hộp (GĐ-C4). */
function goHome() {
  // Về Chính nếu đã có trong ngăn xếp, nếu không (vd. mở thẳng bằng liên kết) thì chuyển tới Chính.
  router.dismissTo('/');
}

/**
 * F4: biểu mẫu tạo hộp (create-capsule.md). Trạng thái nằm ở `createSession` (bộ nhớ, không lưu đĩa).
 * Kiểm tra bằng `validateNewCapsule` (thuần) khi chạm "Xem trước"; sau lần chạm đầu lỗi cập nhật theo lúc nhập.
 */
export function CreateFormScreen({ type: typeParam }: { type: string | string[] | undefined }) {
  const raw = Array.isArray(typeParam) ? typeParam[0] : typeParam;
  const type: CapsuleType | null = isCapsuleType(raw) ? raw : null;

  useEffect(() => {
    if (type) createSession.setType(type);
  }, [type]);

  if (type === null) return <InvalidType />;
  return <CreateForm type={type} />;
}

function InvalidType() {
  const theme = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader variant="back" title={vi.selectType.title} onBack={() => router.back()} />
      <View style={styles.invalid}>
        <AppText variant="body" color="secondary" style={styles.center} accessibilityRole="alert">
          {vi.createForm.invalidType}
        </AppText>
        <Button variant="secondary" label={vi.common.back} onPress={() => router.back()} />
      </View>
    </View>
  );
}

function CreateForm({ type }: { type: CapsuleType }) {
  const theme = useTheme();
  const c = theme.color;
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const draft = useCreateDraft();
  const picker = usePhotoPicker();

  const label = capsuleTypeMeta[type].label;
  const withQuestion = hasReflection(type);
  const dirty = isDraftDirty(draft);

  // --- Trạng thái giao diện (không phải dữ liệu biểu mẫu) ---
  /** Thời điểm chạm "Xem trước" gần nhất; null = chưa thử, chưa hiện lỗi. */
  const [attemptAt, setAttemptAt] = useState<number | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  /** Mốc "bây giờ" lúc chọn thời điểm mở, để tính "mở sau X ngày" ổn định khi hiển thị. */
  const [unlockNow, setUnlockNow] = useState(() => nowMs());
  const [photoDenied, setPhotoDenied] = useState(false);
  const [picking, setPicking] = useState(false);
  const [toast, setToast] = useState<{ message: string; nonce: number } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast((t) => ({ message, nonce: (t?.nonce ?? 0) + 1 }));
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  // --- Kiểm tra dữ liệu ---
  const errors: NewCapsuleErrors =
    attemptAt === null
      ? {}
      : validateNewCapsule(
          {
            type,
            content: draft.content,
            reflectionQuestion: withQuestion ? draft.reflectionQuestion : null,
            unlockAt: draft.unlockAt,
            photoCount: draft.photos.length,
          },
          attemptAt,
        );

  // --- Dữ liệu thay đổi khi ở màn khác hoặc ở nền (E9, E12, ảnh mất) ---
  // Điều chỉnh trạng thái ngay lúc vẽ (không dùng effect): chỉ đổi khi cờ trong phiên đổi.
  // Xem trước phát hiện thời điểm mở đã thành quá khứ -> hiện lỗi tại trường thời điểm mở.
  const [seenExpired, setSeenExpired] = useState(false);
  if (draft.unlockExpired !== seenExpired) {
    setSeenExpired(draft.unlockExpired);
    if (draft.unlockExpired) setAttemptAt(nowMs());
  }
  // Có ảnh không còn tồn tại (Xem trước hoặc F5 báo) -> báo ngắn, ảnh đó có khung cảnh báo.
  const missingKey = draft.missingPhotoIds.join(',');
  const [seenMissing, setSeenMissing] = useState('');
  if (missingKey !== seenMissing) {
    setSeenMissing(missingKey);
    if (missingKey) showToast(vi.createForm.photoMissing);
  }
  // Quay lại từ nền: thời điểm mở có thể đã thành quá khứ trong lúc ứng dụng ở nền.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const { unlockAt } = createSession.get();
      if (unlockAt !== null && validateUnlockAt(unlockAt, nowMs()) !== null) setAttemptAt(nowMs());
    });
    return () => sub.remove();
  }, []);

  // --- Cuộn tới trường ---
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [fieldY, setFieldY] = useState<Partial<Record<FieldKey, number>>>({});
  const onFieldLayout = (key: FieldKey) => (e: LayoutChangeEvent) => {
    const y = e.nativeEvent.layout.y;
    setFieldY((prev) => (prev[key] === y ? prev : { ...prev, [key]: y }));
  };
  const scrollToField = (key: FieldKey) => {
    const y = fieldY[key];
    if (y === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - space[4]), animated: !reduce });
  };
  /** Bàn phím mở thì cuộn để trường đang gõ nằm trên bàn phím (E15). */
  const focusScroll = (key: FieldKey) => {
    setTimeout(() => scrollToField(key), KEYBOARD_SCROLL_DELAY_MS);
  };

  // --- Thoát biểu mẫu khi đã có dữ liệu (AC 4.9) ---
  const disablePrevention = usePreventRemove(dirty, () => {
    haptic.warning();
    setDiscardOpen(true);
  });

  const confirmDiscard = () => {
    setDiscardOpen(false);
    disablePrevention();
    createSession.reset();
    goHome();
  };

  /** "Đổi": về chọn loại, giữ dữ liệu, không hỏi (E10). */
  const changeType = () => {
    disablePrevention();
    if (router.canGoBack()) router.back();
    else router.replace('/create/type');
  };

  // --- Ảnh ---
  const addPhoto = async () => {
    if (picking) return;
    setPicking(true);
    try {
      const result = await picker.pick(draft.photos.length);
      switch (result.status) {
        case 'denied':
          setPhotoDenied(true);
          break;
        case 'full':
          showToast(vi.createForm.maxPhotos);
          break;
        case 'error':
          showToast(vi.createForm.photoSomeFailed);
          break;
        case 'picked':
          setPhotoDenied(false);
          createSession.addPhotos(result.photos);
          if (result.failed > 0) showToast(vi.createForm.photoSomeFailed);
          else if (result.overLimit > 0) showToast(vi.createForm.maxPhotos);
          break;
        case 'canceled':
          break;
      }
    } finally {
      setPicking(false);
    }
  };

  // --- Xem trước ---
  const onPreview = () => {
    const now = nowMs();
    setAttemptAt(now);
    const found = validateNewCapsule(
      {
        type,
        content: draft.content,
        reflectionQuestion: withQuestion ? draft.reflectionQuestion : null,
        unlockAt: draft.unlockAt,
        photoCount: draft.photos.length,
      },
      now,
    );
    if (hasErrors(found)) {
      haptic.error();
      setShakeKey((k) => k + 1);
      const first: FieldKey | null = found.content
        ? 'content'
        : found.reflectionQuestion
          ? 'reflectionQuestion'
          : found.unlockAt
            ? 'unlockAt'
            : null;
      if (first) {
        scrollToField(first);
        const message = found[first]?.message;
        if (message) AccessibilityInfo.announceForAccessibility(message);
      }
      return;
    }
    const missing = findMissingPhotos(draft.photos);
    if (missing.length > 0) {
      haptic.error();
      createSession.flagMissingPhotos(missing);
      showToast(vi.createForm.photoMissing);
      return;
    }
    router.push('/create/preview');
  };

  // --- Bố cục ---
  const contentWidth = Math.min(width, maxContentWidth) - space[5] * 2;
  const tileSize = Math.min(PHOTO_THUMB_SIZE, Math.floor((contentWidth - space[3] * MAX_PHOTOS) / (MAX_PHOTOS + 1)));
  const photosFull = draft.photos.length >= MAX_PHOTOS;
  const unlockText =
    draft.unlockAt === null
      ? vi.createForm.unlockNone
      : `${formatUnlockDateTime(draft.unlockAt)} (${formatOpensIn(draft.unlockAt, unlockNow).replaceAll(' ', NBSP)})`;
  const photoUris = draft.photos.map((p) => p.uri);

  return (
    <View style={[styles.root, { backgroundColor: c.bg.base }]}>
      <ScreenHeader variant="back" title={vi.createForm.title(label)} onBack={() => router.back()} />
      {/* iOS: đệm theo bàn phím. Android: cửa sổ tự co lại (adjustResize) nên KHÔNG đệm thêm, nếu không bị đệm hai lần. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}>
          <View style={styles.typeRow}>
            <TypeChip type={type} />
            <Button
              variant="text"
              label={vi.createForm.changeType}
              accessibilityLabel={vi.createForm.changeTypeA11y}
              onPress={changeType}
            />
          </View>

          <TextField
            label={vi.createForm.contentLabel}
            required
            value={draft.content}
            onChangeText={createSession.setContent}
            maxLength={CONTENT_MAX_LENGTH}
            warnAt={WARN_AT}
            placeholder={vi.createForm.contentPlaceholder}
            multiline
            maxInputHeight={height * 0.4}
            accessibilityLabel={vi.createForm.contentA11y}
            error={errors.content?.message}
            shakeKey={errors.content ? shakeKey : 0}
            onTruncated={(max) => showToast(vi.createForm.truncated(max))}
            onFocus={() => focusScroll('content')}
            onLayout={onFieldLayout('content')}
            testID="field-content"
          />

          <View style={styles.section}>
            <View style={styles.photoHeader}>
              <AppText variant="label">{vi.createForm.photosLabel}</AppText>
              <AppText variant="caption" color="muted" accessibilityLabel={`${draft.photos.length} trên ${MAX_PHOTOS}`}>
                {`${draft.photos.length}/${MAX_PHOTOS}`}
              </AppText>
            </View>
            <View style={styles.photoRow}>
              <AddPhotoTile
                size={tileSize}
                disabled={photosFull}
                busy={picking}
                onPress={addPhoto}
              />
              {draft.photos.map((p, i) => (
                <PhotoThumb
                  key={p.id}
                  uri={p.uri}
                  index={i + 1}
                  total={draft.photos.length}
                  size={tileSize}
                  invalid={draft.missingPhotoIds.includes(p.id)}
                  onPress={() => setViewerIndex(i)}
                  onRemove={() => createSession.removePhoto(p.id)}
                />
              ))}
            </View>
            {photosFull ? (
              <AppText variant="caption" color="muted">
                {vi.createForm.maxPhotos}
              </AppText>
            ) : null}
            {photoDenied ? (
              <Banner
                tone="warning"
                testID="photo-permission-banner"
                message={vi.createForm.photoPermission}
                actionLabel={vi.createForm.openSettings}
                onAction={picker.openSettings}
              />
            ) : null}
          </View>

          {withQuestion ? (
            <TextField
              label={vi.createForm.questionLabel}
              required
              helperText={type === 'decision' ? vi.createForm.questionHintRating : vi.createForm.questionHintYesNo}
              value={draft.reflectionQuestion}
              onChangeText={createSession.setReflectionQuestion}
              maxLength={QUESTION_MAX_LENGTH}
              placeholder={vi.createForm.questionPlaceholder[type as Exclude<CapsuleType, 'memory'>]}
              multiline
              singleParagraph
              minInputHeight={56}
              accessibilityLabel={vi.createForm.questionA11y}
              error={errors.reflectionQuestion?.message}
              shakeKey={errors.reflectionQuestion ? shakeKey : 0}
              onTruncated={(max) => showToast(vi.createForm.truncated(max))}
              onFocus={() => focusScroll('reflectionQuestion')}
              onLayout={onFieldLayout('reflectionQuestion')}
              testID="field-question"
            />
          ) : null}

          <View style={styles.section} onLayout={onFieldLayout('unlockAt')}>
            <View style={styles.labelRow}>
              <AppText variant="label" importantForAccessibility="no">
                {vi.createForm.unlockLabel}
              </AppText>
              <AppText variant="label" color="accent" importantForAccessibility="no">
                {' *'}
              </AppText>
            </View>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={vi.createForm.unlockRowA11y(unlockText)}
              accessibilityHint={errors.unlockAt?.message}
              onPress={() => setSheetOpen(true)}
              pressedScale={0.99}
              testID="unlock-row"
              style={[
                styles.unlockRow,
                {
                  backgroundColor: c.bg.surface,
                  borderColor: errors.unlockAt ? c.error.main : c.border.strong,
                },
              ]}>
              <AppText
                variant="body"
                color={draft.unlockAt === null ? 'muted' : 'primary'}
                style={styles.flex}
                importantForAccessibility="no">
                {unlockText}
              </AppText>
              <Ionicons name="chevron-forward" size={20} color={c.text.secondary} importantForAccessibility="no" />
            </PressableScale>
            {errors.unlockAt ? (
              <View accessibilityLiveRegion="polite" style={styles.errorRow}>
                <Ionicons name="warning-outline" size={16} color={c.error.main} importantForAccessibility="no" />
                <AppText variant="caption" color="error" style={styles.flex}>
                  {errors.unlockAt.message}
                </AppText>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { borderTopColor: c.border.subtle, paddingBottom: Math.max(insets.bottom, space[4]) },
          ]}>
          <Button label={vi.createForm.preview} onPress={onPreview} />
        </View>
      </KeyboardAvoidingView>

      <Toast message={toast?.message ?? null} nonce={toast?.nonce} onDismiss={dismissToast} bottom={120 + insets.bottom} />

      <UnlockTimeSheet
        visible={sheetOpen}
        unlockAt={draft.unlockAt}
        preset={draft.unlockPreset}
        onCancel={() => setSheetOpen(false)}
        onDone={(unlockAt, preset) => {
          createSession.setUnlock(unlockAt, preset);
          setUnlockNow(nowMs());
          setSheetOpen(false);
        }}
      />

      <PhotoViewer
        visible={viewerIndex !== null}
        uris={photoUris}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />

      <ConfirmDialog
        visible={discardOpen}
        title={vi.discardDialog.title}
        message={vi.discardDialog.message}
        secondary={{ label: vi.discardDialog.stay, onPress: () => setDiscardOpen(false) }}
        primary={{
          label: vi.discardDialog.discard,
          accessibilityLabel: vi.discardDialog.discardA11y,
          onPress: confirmDiscard,
          destructive: true,
        }}
      />
    </View>
  );
}

type AddTileProps = { size: number; disabled: boolean; busy: boolean; onPress: () => void };

/** Ô "+ Thêm ảnh": viền nét đứt, vô hiệu khi đủ 3 ảnh. */
function AddPhotoTile({ size, disabled, busy, onPress }: AddTileProps) {
  const theme = useTheme();
  const c = theme.color;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={disabled ? vi.createForm.addPhotoDisabledA11y : vi.createForm.addPhoto}
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      testID="add-photo"
      style={[
        styles.addTile,
        { width: size, height: size, borderColor: c.border.strong, opacity: disabled ? 0.4 : 1 },
      ]}>
      <Ionicons name="add" size={22} color={c.text.secondary} importantForAccessibility="no" />
      <AppText variant="caption" color="secondary" style={styles.center} importantForAccessibility="no">
        {vi.createForm.addPhoto}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  invalid: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[6], padding: space[5] },
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[6],
    gap: space[6],
  },
  typeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { gap: space[2] },
  labelRow: { flexDirection: 'row' },
  photoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  addTile: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: minTouch,
    minHeight: minTouch,
    gap: 2,
  },
  unlockRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  footer: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
