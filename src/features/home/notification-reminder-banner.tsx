import { Linking, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/banner';
import { vi } from '@/i18n/vi';
import { maxContentWidth, space } from '@/theme';

type Props = {
  visible: boolean;
  onDismiss: () => void;
  /** Mặc định mở cài đặt thông báo của hệ điều hành. */
  onOpenSettings?: () => void;
};

const openOsSettings = () => {
  void Linking.openSettings().catch(() => {});
};

/** Biểu ngữ "Bật thông báo để biết khi hộp sẵn sàng" + "Mở Cài đặt" + (x). Không chặn thao tác. */
export function NotificationReminderBanner({ visible, onDismiss, onOpenSettings = openOsSettings }: Props) {
  if (!visible) return null;
  return (
    <View style={styles.root}>
      <Banner
        tone="info"
        icon="notifications-outline"
        message={vi.notificationReminder.message}
        actionLabel={vi.notificationReminder.openSettings}
        onAction={onOpenSettings}
        onDismiss={onDismiss}
        dismissLabel={vi.notificationReminder.dismissA11y}
        testID="notification-reminder"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space[5], paddingBottom: space[3] },
});
