import { useCallback, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import type { EpochMs } from '@/domain/capsule';
import { DAY } from '@/domain/countdown';
import { formatDateOnly, formatTimeOnly, formatUnlockDateTime } from '@/domain/format-date';
import { type UnlockPreset, addPreset, floorToMinute, formatOpensIn } from '@/domain/unlock-presets';
import { maxUnlockAt, validateUnlockAt } from '@/domain/validation';
import { vi } from '@/i18n/vi';
import { nowMs } from '@/lib/clock';
import { haptic } from '@/lib/haptics';
import { maxFontScale, motion, radius, space, useTheme } from '@/theme';

type Props = {
  visible: boolean;
  /** Giá trị hiện có của biểu mẫu (null nếu chưa chọn). */
  unlockAt: EpochMs | null;
  /** Lựa chọn nhanh đã dùng, để đánh dấu lại khi mở lại tấm. */
  preset: UnlockPreset | null;
  /** Đóng không đổi gì (Hủy, chạm ngoài, kéo xuống, phím quay lại). */
  onCancel: () => void;
  /** Nút "Xong" khi hợp lệ. `preset` là null nếu tùy chỉnh. */
  onDone: (unlockAt: EpochMs, preset: UnlockPreset | null) => void;
};

/** Tấm chọn thời điểm mở (unlock-time-picker.md): 1 tuần / 1 tháng / 1 năm / Tùy chỉnh ngày giờ. */
export function UnlockTimeSheet({ visible, unlockAt, preset, onCancel, onDone }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onCancel} title={vi.unlockSheet.title}>
      {/* Chỉ gắn thân tấm khi đang mở để mỗi lần mở lấy lại "bây giờ" và giá trị hiện có. */}
      {visible ? <SheetBody unlockAt={unlockAt} preset={preset} onCancel={onCancel} onDone={onDone} /> : null}
    </BottomSheet>
  );
}

type Choice = UnlockPreset | 'custom';

const PRESETS: readonly { key: UnlockPreset; label: string }[] = [
  { key: 'week', label: vi.unlockSheet.week },
  { key: 'month', label: vi.unlockSheet.month },
  { key: 'year', label: vi.unlockSheet.year },
];

function SheetBody({ unlockAt, preset, onCancel, onDone }: Omit<Props, 'visible'>) {
  const theme = useTheme();
  const c = theme.color;
  const reduce = useReducedMotion();
  const [now, setNow] = useState(() => nowMs());
  const [value, setValue] = useState<EpochMs | null>(unlockAt);
  const [choice, setChoice] = useState<Choice | null>(() => (preset ? preset : unlockAt !== null ? 'custom' : null));

  const error = value === null ? null : validateUnlockAt(value, now);
  const valid = value !== null && error === null;

  const previews = useMemo(
    () => PRESETS.map((p) => ({ ...p, at: addPreset(now, p.key) })),
    [now],
  );

  const choosePreset = (key: UnlockPreset) => {
    const t = nowMs();
    setNow(t);
    setValue(addPreset(t, key));
    setChoice(key);
    haptic.selection();
  };

  const chooseCustom = () => {
    if (choice === 'custom') return;
    const t = nowMs();
    setNow(t);
    // Điểm khởi đầu của bộ chọn: giữ giá trị đang có, nếu chưa có thì ngày mai cùng giờ (GĐ-T2).
    setValue((v) => v ?? floorToMinute(t) + DAY);
    setChoice('custom');
  };

  const merge = useCallback((base: EpochMs, picked: Date, part: 'date' | 'time') => {
    const b = new Date(base);
    const next =
      part === 'date'
        ? new Date(picked.getFullYear(), picked.getMonth(), picked.getDate(), b.getHours(), b.getMinutes())
        : new Date(b.getFullYear(), b.getMonth(), b.getDate(), picked.getHours(), picked.getMinutes());
    return next.getTime();
  }, []);

  const openAndroid = (mode: 'date' | 'time') => {
    if (value === null) return;
    const t = nowMs();
    setNow(t);
    DateTimePickerAndroid.open({
      value: new Date(value),
      mode,
      is24Hour: true,
      minimumDate: mode === 'date' ? new Date(t) : undefined,
      maximumDate: mode === 'date' ? new Date(maxUnlockAt(t)) : undefined,
      onValueChange: (_e, picked) => setValue((v) => merge(v ?? t, picked, mode)),
    });
  };

  const done = () => {
    if (value === null) return;
    const t = nowMs();
    setNow(t);
    // Kiểm tra lại lúc chạm "Xong": nếu đã trôi qua mốc hợp lệ thì hiện lỗi thay vì đóng.
    if (validateUnlockAt(value, t) !== null) return;
    onDone(value, choice === 'custom' ? null : choice);
  };

  const opensIn = value === null ? '' : formatOpensIn(value, now);
  const summaryText = value === null ? '' : vi.unlockSheet.summary(formatUnlockDateTime(value), opensIn);

  return (
    <View style={styles.root}>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {previews.map((p) => (
          <ChoiceChip
            key={p.key}
            label={p.label}
            a11yLabel={vi.unlockSheet.chipA11y(p.label, formatUnlockDateTime(p.at))}
            selected={choice === p.key}
            onPress={() => choosePreset(p.key)}
          />
        ))}
      </View>
      <ChoiceChip
        label={vi.unlockSheet.custom}
        selected={choice === 'custom'}
        onPress={chooseCustom}
        fullWidth
      />

      {choice === 'custom' && value !== null ? (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(motion.base)} style={styles.custom}>
          {Platform.OS === 'android' ? (
            <>
              <ValueRow label={vi.unlockSheet.date} text={formatDateOnly(value)} onPress={() => openAndroid('date')} />
              <ValueRow label={vi.unlockSheet.time} text={formatTimeOnly(value)} onPress={() => openAndroid('time')} />
            </>
          ) : (
            <DateTimePicker
              value={new Date(value)}
              mode="datetime"
              display="spinner"
              themeVariant="dark"
              textColor={c.text.primary}
              locale="vi-VN"
              minimumDate={new Date(now)}
              maximumDate={new Date(maxUnlockAt(now))}
              onValueChange={(_e, picked) => setValue(floorToMinute(picked.getTime()))}
            />
          )}
        </Animated.View>
      ) : null}

      <View style={styles.summary} accessibilityLiveRegion="polite">
        {valid ? (
          <AppText variant="body" color="secondary" style={styles.center}>
            {summaryText}
          </AppText>
        ) : null}
        {error ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.errorRow}>
            <Ionicons name="warning-outline" size={16} color={c.error.main} importantForAccessibility="no" />
            <AppText variant="caption" color="error" maxFontSizeMultiplier={maxFontScale} style={styles.errorText}>
              {error.message}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button variant="secondary" label={vi.unlockSheet.cancel} onPress={onCancel} style={styles.flex} />
        <Button label={vi.unlockSheet.done} disabled={!valid} onPress={done} style={styles.flex} />
      </View>
    </View>
  );
}

type ChipProps = {
  label: string;
  a11yLabel?: string;
  selected: boolean;
  onPress: () => void;
  fullWidth?: boolean;
};

/** Chip lựa chọn đơn: đã chọn = nền nổi + viền 2 pt vàng + dấu tích (không chỉ dựa vào màu). */
function ChoiceChip({ label, a11yLabel, selected, onPress, fullWidth }: ChipProps) {
  const theme = useTheme();
  const c = theme.color;
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.chip,
        fullWidth ? styles.chipFull : styles.chipThird,
        {
          backgroundColor: selected ? c.bg.raised : c.bg.surface,
          borderColor: selected ? c.accent.main : c.border.strong,
          borderWidth: selected ? 2 : 1.5,
        },
      ]}>
      {selected ? (
        <Ionicons name="checkmark-circle" size={18} color={c.accent.main} importantForAccessibility="no" />
      ) : null}
      <AppText variant="bodyStrong" maxFontSizeMultiplier={maxFontScale} style={styles.center}>
        {label}
      </AppText>
    </PressableScale>
  );
}

function ValueRow({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  const theme = useTheme();
  const c = theme.color;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text}`}
      onPress={onPress}
      style={[styles.valueRow, { backgroundColor: c.bg.surface, borderColor: c.border.subtle }]}>
      <AppText variant="body" color="muted">
        {`${label}:`}
      </AppText>
      <AppText variant="bodyStrong" style={styles.rowValue}>
        {text}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { gap: space[3] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: space[2],
    paddingVertical: space[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
  },
  chipThird: { flexGrow: 1, flexBasis: '30%' },
  chipFull: { width: '100%' },
  center: { textAlign: 'center' },
  custom: { gap: space[2] },
  valueRow: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
  },
  rowValue: { flexShrink: 1, textAlign: 'right' },
  summary: { gap: space[2], minHeight: space[6] },
  errorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[1] },
  errorText: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: space[3], marginTop: space[2] },
  flex: { flex: 1, paddingHorizontal: space[2] },
});
