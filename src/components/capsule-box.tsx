import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, useTheme } from '@/theme';

// Vầng sáng giả xuyên tâm bằng vài vòng tròn chồng nhau, rất mờ (không dùng bóng hay làm mờ nền).
const HALO_RINGS = [
  [1, 0.012],
  [0.78, 0.016],
  [0.56, 0.022],
] as const;

/**
 * Hình hộp thời gian đóng (bản tĩnh đơn giản cho trạng thái trống): vầng sáng, thân, nắp, ổ khóa vàng, đốm sao.
 * Chỉ trang trí, ẩn khỏi trình đọc màn hình. Bản tách lớp có hoạt ảnh làm ở màn khóa/mở hộp.
 */
export function CapsuleBox({ size = 180 }: { size?: number }) {
  const theme = useTheme();
  const c = theme.color;
  const u = size / 180; // đơn vị theo kích thước tham chiếu 180
  const bodyW = 104 * u;
  const bodyH = 70 * u;
  const lidH = 28 * u;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { width: size, height: size }]}>
      {HALO_RINGS.map(([scale, alpha]) => (
        <View
          key={scale}
          style={[
            styles.halo,
            { width: size * scale, height: size * scale, borderRadius: size, backgroundColor: c.accent.main, opacity: alpha },
          ]}
        />
      ))}
      <View style={{ width: bodyW + 12 * u, alignItems: 'center' }}>
        <View
          style={{
            width: bodyW + 12 * u,
            height: lidH,
            borderTopLeftRadius: radius.md * u,
            borderTopRightRadius: radius.md * u,
            borderBottomLeftRadius: 4 * u,
            borderBottomRightRadius: 4 * u,
            backgroundColor: c.bg.raised,
            borderWidth: 1,
            borderColor: c.border.strong,
          }}
        />
        <View
          style={{
            width: bodyW,
            height: bodyH,
            marginTop: -1,
            borderBottomLeftRadius: radius.md * u,
            borderBottomRightRadius: radius.md * u,
            backgroundColor: c.bg.surface,
            borderWidth: 1,
            borderColor: c.border.strong,
            alignItems: 'center',
          }}>
          <View
            style={[
              styles.lock,
              { width: 30 * u, height: 30 * u, borderRadius: 15 * u, backgroundColor: c.accent.main, top: -15 * u },
            ]}>
            <Ionicons name="lock-closed" size={16 * u} color={c.text.onAccent} />
          </View>
        </View>
      </View>
      <Ionicons name="sparkles-outline" size={22 * u} color={c.accent.main} style={[styles.star, { top: 14 * u, right: 22 * u }]} />
      <Ionicons name="sparkles-outline" size={14 * u} color={c.type.memory.main} style={[styles.star, { bottom: 30 * u, left: 18 * u }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  lock: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute' },
});
