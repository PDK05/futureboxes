import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/app-text';
import { CapsuleCard } from '@/components/capsule-card';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FabAdd } from '@/components/fab-add';
import { LockedCapsuleSheet } from '@/components/locked-capsule-sheet';
import { HeaderAction, ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Toast } from '@/components/toast';
import { getCapsuleStatusInfo } from '@/data/capsule-repository';
import { type EpochMs, type PendingCapsuleCard, getCardStatus } from '@/domain/capsule';
import { formatCountdown, formatCountdownSpoken } from '@/domain/countdown';
import { vi } from '@/i18n/vi';
import { haptic } from '@/lib/haptics';
import { maxContentWidth, motion, space, useTheme } from '@/theme';
import { notificationReminder, useNotificationReminderVisible } from './notification-reminder';
import { NotificationReminderBanner } from './notification-reminder-banner';
import { useCountdownClock } from './use-countdown-clock';
import { useHomeCapsules } from './use-home-capsules';
import { useReadyLatch } from './use-ready-latch';
import { useSyncDueCapsules } from './use-sync-due-capsules';

const COLUMNS = 2;
const BREATHING_LIMIT = 3;
const FAB_SIZE = 56;
const NAV_GUARD_MS = 600;

/** Hộp còn có thể mở? false khi đã bị xóa hoặc đã mở ở nơi khác. Lỗi đọc thì cứ cho đi tiếp (F8 tự xử lý). */
async function isStillOpenable(id: string): Promise<boolean> {
  try {
    const info = await getCapsuleStatusInfo(id);
    return info !== null && info.status !== 'opened';
  } catch {
    return true;
  }
}

type HomeCardProps = {
  card: PendingCapsuleCard;
  index: number;
  now: EpochMs;
  latchedReady: ReadonlySet<string>;
  width: number;
  breathing: boolean;
  onCardPress: (card: PendingCapsuleCard) => void;
};

const HomeCard = memo(function HomeCard({ card, index, now, latchedReady, width, breathing, onCardPress }: HomeCardProps) {
  const status = getCardStatus(card, now, latchedReady);
  const remaining = card.unlockAt - now;
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 40)
        .duration(motion.base)
        .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })}
      style={{ width }}>
      <CapsuleCard
        type={card.type}
        status={status}
        countdownText={status === 'locked' ? formatCountdown(remaining) : null}
        spokenCountdown={status === 'locked' ? formatCountdownSpoken(remaining) : null}
        width={width}
        breathing={breathing}
        onPress={() => onCardPress(card)}
      />
    </Animated.View>
  );
});

/** Màn hình Chính (F2): lưới tối đa 6 hộp chưa mở, trạng thái trống/đang tải/lỗi, tấm hộp đang khóa. */
export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { status, capsules, moreCount, reload } = useHomeCapsules();
  const now = useCountdownClock(capsules.map((c) => c.unlockAt));
  useSyncDueCapsules(capsules, now);
  const latchedReady = useReadyLatch(capsules, now);
  const [notice, setNotice] = useState<{ text: string; nonce: number } | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const reminderVisible = useNotificationReminderVisible();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [sheet, setSheet] = useState<{ card: PendingCapsuleCard; visible: boolean } | null>(null);

  // F7: chạm thông báo dẫn về đây với `notice` (gone/error: toast; locked: tấm "Chưa đến giờ mở" của hộp `id`).
  const params = useLocalSearchParams<{ notice?: string; id?: string; n?: string }>();
  const [handledNotice, setHandledNotice] = useState<string | null>(null);
  if (params.notice && params.n && params.n !== handledNotice) {
    if (params.notice === 'gone' || params.notice === 'error') {
      setHandledNotice(params.n);
      const text = params.notice === 'gone' ? vi.home.capsuleGone : vi.openCapsule.loadError;
      setNotice((prev) => ({ text, nonce: (prev?.nonce ?? 0) + 1 }));
    } else if (params.notice === 'locked' && status === 'ready') {
      setHandledNotice(params.n);
      const card = capsules.find((c) => c.id === params.id);
      if (card) setSheet({ card, visible: true });
    }
  }

  const contentWidth = Math.min(windowWidth, maxContentWidth);
  const cardWidth = Math.floor((contentWidth - 2 * space[5] - space[3]) / COLUMNS);

  // Chống chạm nhanh nhiều lần (E7): chỉ điều hướng một lần trong khoảng ngắn.
  const lastNav = useRef(0);
  const navigate = useCallback((go: () => void) => {
    const t = Date.now();
    if (t - lastNav.current < NAV_GUARD_MS) return;
    lastNav.current = t;
    go();
  }, []);

  const openCapsule = useCallback(
    async (id: string) => {
      if (!(await isStillOpenable(id))) {
        // F2: hộp đã không còn (xóa/mở ở nơi khác) -> báo ngắn và tải lại danh sách.
        if (!mounted.current) return;
        setNotice((n) => ({ text: vi.home.capsuleGone, nonce: (n?.nonce ?? 0) + 1 }));
        reload();
        return;
      }
      if (!mounted.current) return;
      navigate(() => router.push({ pathname: '/capsule/[id]/open', params: { id } }));
    },
    [navigate, reload],
  );

  const onCardPress = useCallback(
    (card: PendingCapsuleCard) => {
      // Trạng thái tính lại lúc chạm, không dựa vào chữ đang hiện.
      if (getCardStatus(card, Date.now(), latchedReady) === 'ready') {
        haptic.light();
        void openCapsule(card.id);
      } else {
        setSheet({ card, visible: true });
      }
    },
    [openCapsule, latchedReady],
  );

  const closeSheet = useCallback(() => setSheet((s) => (s ? { ...s, visible: false } : s)), []);
  const openFromSheet = useCallback(() => {
    if (!sheet) return;
    const id = sheet.card.id;
    setSheet({ ...sheet, visible: false });
    void openCapsule(id);
  }, [sheet, openCapsule]);

  const goCreate = useCallback(() => navigate(() => router.push('/create/type')), [navigate]);
  const goArchive = useCallback(() => navigate(() => router.push('/archive')), [navigate]);

  // Báo trình đọc màn hình một lần khi có thẻ vừa chuyển sang sẵn sàng.
  const readyCount = capsules.filter((c) => getCardStatus(c, now, latchedReady) === 'ready').length;
  const prevReady = useRef<number | null>(null);
  useEffect(() => {
    if (status !== 'ready') return;
    if (prevReady.current !== null && readyCount > prevReady.current) {
      AccessibilityInfo.announceForAccessibility(vi.home.becameReady);
    }
    prevReady.current = readyCount;
  }, [readyCount, status]);

  const isEmpty = status === 'ready' && capsules.length === 0;
  const showFab = !isEmpty;
  const scrollBottom = FAB_SIZE + space[5] + space[4] + Math.max(insets.bottom, 0);

  let readyIndex = 0;

  return (
    <View style={[styles.root, { backgroundColor: theme.color.bg.base }]}>
      <ScreenHeader
        variant="root"
        title={vi.appName}
        trailing={<HeaderAction icon="archive-outline" label={vi.home.archive} onPress={goArchive} />}
      />

      <NotificationReminderBanner visible={reminderVisible} onDismiss={notificationReminder.dismiss} />

      {status === 'loading' ? (
        <ScrollView
          scrollEnabled={false}
          contentContainerStyle={[styles.content, { paddingBottom: scrollBottom }]}>
          <View
            accessible
            accessibilityLabel={vi.home.loading}
            accessibilityState={{ busy: true }}
            style={[styles.grid, { maxWidth: contentWidth - 2 * space[5] }]}>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} width={cardWidth} height={cardWidth} />
            ))}
          </View>
        </ScrollView>
      ) : status === 'error' ? (
        <View style={styles.center}>
          <ErrorState title={vi.home.errorTitle} retryLabel={vi.home.retry} onRetry={reload} />
        </View>
      ) : isEmpty ? (
        <View style={styles.center}>
          <EmptyState
            title={vi.home.emptyTitle}
            message={vi.home.emptyMessage}
            actionLabel={vi.home.create}
            onAction={goCreate}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: scrollBottom }]}>
          <View style={[styles.grid, { maxWidth: contentWidth - 2 * space[5] }]}>
            {capsules.map((card, index) => {
              const ready = getCardStatus(card, now, latchedReady) === 'ready';
              const breathing = ready && readyIndex++ < BREATHING_LIMIT;
              return (
                <HomeCard
                  key={card.id}
                  card={card}
                  index={index}
                  now={now}
                  latchedReady={latchedReady}
                  width={cardWidth}
                  breathing={breathing}
                  onCardPress={onCardPress}
                />
              );
            })}
          </View>
          {moreCount > 0 ? (
            <AppText variant="body" color="secondary" style={styles.more}>
              {vi.home.moreWaiting(moreCount)}
            </AppText>
          ) : null}
        </ScrollView>
      )}

      {showFab ? (
        <View
          pointerEvents="box-none"
          style={[styles.fab, { bottom: Math.max(insets.bottom, 0) + space[5] }]}>
          <FabAdd onPress={goCreate} />
        </View>
      ) : null}

      <Toast
        message={notice?.text ?? null}
        nonce={notice?.nonce}
        onDismiss={dismissNotice}
        bottom={Math.max(insets.bottom, 0) + space[5] + FAB_SIZE + space[4]}
      />

      {sheet ? (
        <LockedCapsuleSheet
          visible={sheet.visible}
          type={sheet.card.type}
          unlockAt={sheet.card.unlockAt}
          now={now}
          onClose={closeSheet}
          onOpen={openFromSheet}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: space[5], paddingTop: space[2], alignItems: 'center' },
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  more: { textAlign: 'center', marginTop: space[4] },
  center: { flex: 1, justifyContent: 'center', paddingBottom: space[12] },
  fab: { position: 'absolute', right: space[5] },
});
