import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/app-text';
import { CapsuleBox } from '@/components/capsule-box';
import { TypeIcon } from '@/components/type-icon';
import { CAPSULE_TYPES } from '@/domain/capsule';
import { type IconName, capsuleTypeMeta, radius, space, useTheme } from '@/theme';

type Props = { size: number };

/** Vòng biểu tượng phụ (lịch, chuông...): nền nổi, viền mảnh, màu nhấn vàng. Trang trí. */
function Badge({ icon, size, style }: { icon: IconName; size: number; style: object }) {
  const c = useTheme().color;
  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg.surface, borderColor: c.border.subtle },
        style,
      ]}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={c.accent.main} />
    </View>
  );
}

/** Trang 1: hộp đóng, có lịch và đồng hồ bên cạnh. */
export function IllustrationWhat({ size }: Props) {
  const badge = Math.round(size * 0.24);
  return (
    <View style={{ width: size, height: size }}>
      <CapsuleBox size={size} state="locked" />
      <Badge icon="calendar-outline" size={badge} style={{ top: size * 0.08, left: 0 }} />
      <Badge icon="time-outline" size={badge} style={{ bottom: size * 0.1, right: 0 }} />
    </View>
  );
}

/** Trang 2: bốn thẻ loại hộp, mỗi thẻ một biểu tượng, một tên và một màu riêng (màu không là kênh duy nhất). */
export function IllustrationTypes({ size }: Props) {
  const c = useTheme().color;
  const tile = Math.round((size - space[3]) / 2);
  const icon = Math.round(tile * 0.42);
  return (
    <View style={[styles.grid, { width: tile * 2 + space[3], gap: space[3] }]}>
      {CAPSULE_TYPES.map((type) => (
        <View
          key={type}
          style={[
            styles.tile,
            { width: tile, height: tile, backgroundColor: c.bg.surface, borderColor: c.type[type].main },
          ]}>
          <TypeIcon type={type} size={icon} />
          <AppText variant="label" style={{ color: c.type[type].main }} maxFontSizeMultiplier={1.3}>
            {capsuleTypeMeta[type].label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** Trang 3: hộp có ổ khóa, kèm đồng hồ cát (đếm ngược) và chuông (thông báo). */
export function IllustrationLock({ size }: Props) {
  const badge = Math.round(size * 0.24);
  return (
    <View style={{ width: size, height: size }}>
      <CapsuleBox size={size} state="locked" />
      <Badge icon="hourglass-outline" size={badge} style={{ top: size * 0.08, left: 0 }} />
      <Badge icon="notifications-outline" size={badge} style={{ top: size * 0.08, right: 0 }} />
    </View>
  );
}

/** Trang 4: điện thoại có khiên bảo vệ; đám mây bị gạch (không lưu lên mạng). */
export function IllustrationDevice({ size }: Props) {
  const c = useTheme().color;
  const phoneW = Math.round(size * 0.52);
  const phoneH = Math.round(size * 0.86);
  const badge = Math.round(size * 0.24);
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.phone,
          { width: phoneW, height: phoneH, backgroundColor: c.bg.surface, borderColor: c.border.strong },
        ]}>
        <View style={[styles.notch, { backgroundColor: c.border.strong }]} />
        <Ionicons name="shield-checkmark-outline" size={Math.round(phoneW * 0.5)} color={c.accent.main} />
      </View>
      <Badge icon="cloud-offline-outline" size={badge} style={{ top: size * 0.06, right: 0 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    borderRadius: radius.card,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  phone: {
    borderRadius: radius.sheet,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
  },
  notch: { position: 'absolute', top: space[3], width: 28, height: 4, borderRadius: 2 },
});
