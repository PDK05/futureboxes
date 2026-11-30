import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import type { CapsuleType } from '@/domain/capsule';
import { radius, useTheme } from '@/theme';

// Vầng sáng giả xuyên tâm bằng vài vòng tròn chồng nhau, rất mờ (không dùng bóng hay làm mờ nền).
const HALO_RINGS = [
  [1, 0.012],
  [0.78, 0.016],
  [0.56, 0.022],
] as const;

// Tia sáng tỏa lên từ khe nắp (độ nghiêng, độ dài tương đối).
const RAYS = [
  [-44, 0.7],
  [-22, 0.95],
  [0, 1],
  [22, 0.95],
  [44, 0.7],
] as const;

const LID_OPEN_DEG = 16; // nắp mở nghiêng quanh bản lề bên trái
const LID_OPEN_LIFT = 12; // và nhấc lên (đơn vị u)
const LOCK_DROP = 12; // ổ khóa chưa cài nằm thấp hơn (đơn vị u)

export type CapsuleBoxState = 'closed' | 'open' | 'locked';

type Props = {
  /** Có loại thì viền và vầng sáng mang màu loại; không thì màu mặc định (vàng nhạt, viền trung tính). */
  type?: CapsuleType;
  size?: number;
  /** Trạng thái tĩnh: `open` (nắp mở, tia sáng), `closed` (nắp đóng, ổ khóa chưa cài), `locked` (đóng và khóa). */
  state?: CapsuleBoxState;
  /** Tiến độ hoạt ảnh (0 đến 1), thay cho `state` khi cần chạy: nắp 0 = đóng, 1 = mở. */
  lid?: SharedValue<number>;
  /** Ổ khóa: 0 = chưa cài (biểu tượng khóa mở, thấp, nhỏ), 1 = đã cài. */
  lock?: SharedValue<number>;
  /** Độ sáng của tia sáng (0 = tắt). */
  rays?: SharedValue<number>;
};

/**
 * Hình hộp thời gian tách lớp (components.md mục 14): vầng sáng, tia sáng, thân, nắp (xoay quanh bản lề), ổ khóa,
 * đốm sao. Chỉ làm động `transform` và `opacity`. Dùng lại ở màn khóa hộp (F5) và mở hộp (F8): truyền shared value
 * `lid`, `lock`, `rays` để điều khiển. Chỉ trang trí, ẩn khỏi trình đọc màn hình.
 */
export function CapsuleBox({ type, size = 180, state = 'locked', lid, lock, rays }: Props) {
  const theme = useTheme();
  const c = theme.color;
  const u = size / 180; // đơn vị theo kích thước tham chiếu 180
  const bodyW = 104 * u;
  const bodyH = 70 * u;
  const lidH = 28 * u;
  const contentH = lidH + bodyH - 1;
  const top = (size - contentH) / 2;

  const staticLid = useSharedValue(state === 'open' ? 1 : 0);
  const staticLock = useSharedValue(state === 'locked' ? 1 : 0);
  const staticRays = useSharedValue(state === 'open' ? 1 : 0);
  const lidP = lid ?? staticLid;
  const lockP = lock ?? staticLock;
  const raysP = rays ?? staticRays;

  const outline = type ? c.type[type].main : c.border.strong;
  const outlineWidth = type ? 1.5 : 1;
  const haloColor = type ? c.type[type].main : c.accent.main;

  const lidStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -lidP.get() * LID_OPEN_LIFT * u }, { rotate: `${-lidP.get() * LID_OPEN_DEG}deg` }],
  }));
  const lockStyle = useAnimatedStyle(() => {
    const p = lockP.get();
    return { transform: [{ translateY: (1 - p) * LOCK_DROP * u }, { scale: 0.8 + 0.2 * p }] };
  });
  const lockOpenIcon = useAnimatedStyle(() => ({ opacity: 1 - lockP.get() }));
  const lockClosedIcon = useAnimatedStyle(() => ({ opacity: lockP.get() }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: raysP.get() }));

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
            { width: size * scale, height: size * scale, borderRadius: size, backgroundColor: haloColor, opacity: alpha },
          ]}
        />
      ))}

      <Animated.View style={[styles.rays, { top: top + lidH - 62 * u, width: 100 * u, height: 62 * u }, raysStyle]}>
        {RAYS.map(([deg, len]) => (
          <View
            key={deg}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 49 * u,
              width: 2 * u,
              height: 56 * u * len,
              borderRadius: u,
              backgroundColor: c.accent.main,
              opacity: 0.8,
              transformOrigin: 'center bottom',
              transform: [{ rotate: `${deg}deg` }],
            }}
          />
        ))}
      </Animated.View>

      <View style={[styles.shadow, { width: bodyW * 1.15, height: 10 * u, top: top + contentH - 2 * u, backgroundColor: c.bg.photo }]} />

      <View style={{ position: 'absolute', top, width: bodyW + 12 * u, alignItems: 'center' }}>
        <Animated.View
          style={[
            {
              width: bodyW + 12 * u,
              height: lidH,
              borderTopLeftRadius: radius.md * u,
              borderTopRightRadius: radius.md * u,
              borderBottomLeftRadius: 4 * u,
              borderBottomRightRadius: 4 * u,
              backgroundColor: c.bg.raised,
              borderWidth: outlineWidth,
              borderColor: outline,
              transformOrigin: 'left bottom',
              justifyContent: 'center',
              zIndex: 2,
            },
            lidStyle,
          ]}>
          <View style={{ height: 3 * u, marginHorizontal: 10 * u, borderRadius: u, backgroundColor: c.accent.main, opacity: 0.75 }} />
        </Animated.View>
        <View
          style={{
            width: bodyW,
            height: bodyH,
            marginTop: -1,
            borderBottomLeftRadius: radius.md * u,
            borderBottomRightRadius: radius.md * u,
            backgroundColor: c.bg.surface,
            borderWidth: outlineWidth,
            borderColor: outline,
            alignItems: 'center',
          }}>
          <Animated.View
            style={[
              styles.lock,
              { width: 30 * u, height: 30 * u, borderRadius: 15 * u, backgroundColor: c.accent.main, top: -15 * u, zIndex: 3 },
              lockStyle,
            ]}>
            <Animated.View style={[styles.lockIcon, lockOpenIcon]}>
              <Ionicons name="lock-open" size={16 * u} color={c.text.onAccent} />
            </Animated.View>
            <Animated.View style={[styles.lockIcon, lockClosedIcon]}>
              <Ionicons name="lock-closed" size={16 * u} color={c.text.onAccent} />
            </Animated.View>
          </Animated.View>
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
  rays: { position: 'absolute', alignSelf: 'center' },
  shadow: { position: 'absolute', alignSelf: 'center', borderRadius: 999, opacity: 0.3 },
  lock: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  lockIcon: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute' },
});
