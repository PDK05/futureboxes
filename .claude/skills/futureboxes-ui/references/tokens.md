# Token thiết kế FutureBoxes (chủ đề tối "Đêm sao thư thả")

Nguồn: `design/design-rules.md` mục 2 (nguồn sự thật), đối chiếu với hệ thiết kế Stitch `assets/13400008598551713965` (mục 11 ghi chỗ lệch). Tên theo dạng `nhóm.vai-trò`. Tương phản (WCAG 2.1) đã được đo trong `design-rules.md`; không đổi màu mà không đo lại.

Thuật ngữ: *tầng gốc* là giá trị thô (`indigo900 = #0F1226`); *tầng ngữ nghĩa* là vai trò (`color.bg.base`). Code giao diện **chỉ dùng tầng ngữ nghĩa**.

## 1. Màu ngữ nghĩa (chủ đề tối)

| Token | Giá trị | Dùng cho |
|-------|---------|----------|
| `color.bg.base` | `#0F1226` | Nền mọi màn hình |
| `color.bg.surface` | `#1B1F3B` | Thẻ hộp, dòng Lưu trữ, ô nhập, khối nội dung |
| `color.bg.raised` | `#262B52` | Tấm trượt đáy, hộp thoại, thông báo ngắn, nút phụ khi nhấn |
| `color.bg.scrim` | `rgba(5,6,16,0.72)` | Lớp phủ sau tấm và hộp thoại |
| `color.bg.photo` | `#000000` | Nền trình xem ảnh |
| `color.text.primary` | `#F4F1FF` | Tiêu đề, nội dung |
| `color.text.secondary` | `#B9B6D6` | Mô tả, nhãn, dòng phụ |
| `color.text.muted` | `#9490BD` | Gợi ý, bộ đếm, chữ giữ chỗ. **Không** dùng trên thứ cao hơn `bg.raised` |
| `color.text.disabled` | `#6B6890` | Chỉ cho thành phần vô hiệu |
| `color.text.onAccent` | `#0F1226` | Chữ trên nền vàng |
| `color.accent` | `#FFC857` | Nút chính, nút nổi (+), hộp `ready`, tiêu điểm |
| `color.accent.pressed` | `#E6AE3C` | Nút chính khi nhấn |
| `color.accent.soft` | `rgba(255,200,87,0.14)` | Nền nhãn "Sẵn sàng mở", vầng sáng |
| `color.border.subtle` | `rgba(255,255,255,0.08)` | Viền thẻ, đường kẻ |
| `color.border.strong` | `#6E73A8` | Viền ô nhập, nút phụ, chấm chỉ báo (thành phần cần 3:1) |
| `color.focus` | `#FFC857` | Vòng tiêu điểm 2 pt, cách 2 pt |
| `color.error` | `#FF8A80` | Lỗi, nút nguy hiểm (luôn kèm biểu tượng + chữ) |
| `color.error.soft` | `rgba(255,138,128,0.14)` | Nền biểu ngữ lỗi, nút "Xóa" khi vuốt |
| `color.success` | `#6EE7A8` | Dấu tích thành công |
| `color.warning` | `#FFB86B` | Bộ đếm từ 1900/2000, khối nhắc nhở |
| `color.warning.soft` | `rgba(255,184,107,0.14)` | Nền khối nhắc nhở |

Quy tắc chọn màu chữ: nền `base`/`surface` dùng `primary`, `secondary`, `muted`; trên `raised` chỉ `primary` và `secondary`.

## 2. Màu và biểu tượng 4 loại hộp

Mỗi loại một màu **và** một biểu tượng, luôn kèm tên loại bằng chữ. Biểu tượng nét tròn, đặt trong vòng tròn `soft`.

| Loại (`CapsuleType`) | Tên hiển thị | `color.type.*` | `.soft` (16%) | `.glow` (30%) | Biểu tượng (Ionicons, đề xuất) | Câu trả lời tự đánh giá |
|------|------|-------|-------|-------|------|------|
| `emotion` | Cảm xúc | `#FF8FA3` | `rgba(255,143,163,0.16)` | `rgba(255,143,163,0.30)` | `heart-outline` (trái tim) | Có/Không |
| `goal` | Mục tiêu | `#5EEAD4` | `rgba(94,234,212,0.16)` | `rgba(94,234,212,0.30)` | `flag-outline` (lá cờ) | Có/Không |
| `memory` | Kỷ niệm | `#C4B5FD` | `rgba(196,181,253,0.16)` | `rgba(196,181,253,0.30)` | `camera-outline` (máy ảnh) | Không có |
| `decision` | Quyết định | `#7DD3FC` | `rgba(125,211,252,0.16)` | `rgba(125,211,252,0.30)` | `compass-outline` (la bàn) | Sao 1 đến 5 |

Kiểm tra bắt buộc khi dựng: Kỷ niệm phải **tím nhạt** (không vàng), Quyết định **xanh trời** (không xám), Cảm xúc **hồng**, Mục tiêu **xanh ngọc**. Ảnh Stitch hay sai các màu này.

Biến thể hiệu ứng ăn mừng (chỉ ở `celebration`): Chúc mừng = `#FFC857` + 4 màu loại + trắng; Trung tính = `#B9B6D6` + `#7DD3FC`; Động viên = `#FFB86B` + `#FF8FA3` (không đỏ); Hoài niệm = `#FFD98A` + `#FFB86B`.

## 3. Phông chữ

Phông **Be Vietnam Pro** (đủ dấu tiếng Việt). Chỉ nạp 400, 600, 700 (thêm 800 chỉ khi đếm ngược lớn cần). Mỗi độ đậm là một tệp phông riêng, nên trong React Native đặt `fontFamily` theo độ đậm và **không** đặt `fontWeight` cùng lúc (Android bỏ qua `fontWeight` với phông tùy chỉnh).

| `fontFamily` | Gói |
|--------------|-----|
| `BeVietnamPro_400Regular` | `@expo-google-fonts/be-vietnam-pro/400Regular` |
| `BeVietnamPro_600SemiBold` | `@expo-google-fonts/be-vietnam-pro/600SemiBold` |
| `BeVietnamPro_700Bold` | `@expo-google-fonts/be-vietnam-pro/700Bold` |

| Token | Cỡ / dòng | Độ đậm | Khoảng chữ | Dùng cho |
|-------|-----------|--------|-----------|----------|
| `type.display` | 32 / 44 | 700 | -0,2 | Lời nhắn lớn ở hiệu ứng |
| `type.title` | 24 / 34 | 700 | 0 | Tiêu đề màn hình, câu hỏi ở Tự đánh giá |
| `type.heading` | 20 / 28 | 600 | 0 | Tiêu đề tấm, hộp thoại, tên loại ở Chi tiết |
| `type.body` | 16 / 24 | 400 | 0 | Nội dung, mô tả |
| `type.body.lg` | 17 / 26 | 400 | 0 | Nội dung hộp ở Mở hộp và Chi tiết |
| `type.body.strong` | 16 / 24 | 600 | 0 | Nhấn mạnh |
| `type.label` | 14 / 20 | 600 | 0,1 | Nhãn trường, nhãn nút, tên loại trên thẻ |
| `type.caption` | 12 / 16 | 400 | 0,2 | Bộ đếm, gợi ý, dòng phụ nhỏ |
| `type.countdown.lg` | 40 / 48 | 700 + số đều | 0 | Đếm ngược ở tấm hộp khóa |
| `type.countdown.sm` | 14 / 20 | 600 + số đều | 0 | Đếm ngược trên thẻ (tối đa 2 dòng) |

- Chiều cao dòng cao (1,4 đến 1,5) để dấu chồng ("ệ", "ữ") không bị cắt. **Luôn đặt `lineHeight`**, không để mặc định.
- Số đều độ rộng: `fontVariant: ['tabular-nums']`. **Chưa kiểm tra** Be Vietnam Pro có đặc tính `tnum`; khi dựng, thử trên Android và iOS với "0:00:45" so "1:11:11". Nếu số vẫn nhảy, đặt `minWidth` cho cụm số (cố định bề rộng 1 hàng) thay vì đổi phông.
- Tối đa 3 đến 4 cỡ chữ mỗi màn hình. Nút và thẻ hộp: `maxFontSizeMultiplier={1.3}`. Phần khác theo hệ thống.
- Nút "Tiếp tục" dùng `type.label` kích thước 16/600 (đã chốt trong `design-rules.md` mục 4.3).

## 4. Khoảng cách (thang 4/8)

| Token | pt | Dùng cho |
|-------|----|----------|
| `space.1` | 4 | Biểu tượng với chữ nhỏ |
| `space.2` | 8 | Khoảng tối thiểu giữa hai vùng chạm |
| `space.3` | 12 | Giữa 2 cột lưới thẻ; hai nút cạnh nhau trong hộp thoại |
| `space.4` | 16 | Đệm trong thẻ; giữa các trường |
| `space.5` | 20 | **Lề ngoài mọi màn hình** |
| `space.6` | 24 | Giữa các nhóm; đệm hộp thoại, tấm |
| `space.8` | 32 | Giữa các phần lớn |
| `space.12` | 48 | Quanh hình minh họa lớn |

Khung tham chiếu 390x844 pt; kiểm tra thêm 360x800 và 320x568. Thẻ hộp rộng `(width - 2*20 - 12) / 2` (154 pt ở 360). Lấy `width` từ `useWindowDimensions()`.

## 5. Bo góc

| Token | pt | Dùng cho |
|-------|----|----------|
| `radius.sm` | 8 | Chip nhỏ, nhãn câu trả lời, ảnh thu nhỏ |
| `radius.md` | 12 | Nút, ô nhập, thông báo ngắn, biểu ngữ |
| `radius.card` | 20 | Thẻ hộp, dòng Lưu trữ, hộp thoại, khối nội dung |
| `radius.sheet` | 28 (hai góc trên) | Tấm trượt đáy |
| `radius.full` | 999 | Nút nổi, vòng biểu tượng, chấm, chip chọn nhanh |

## 6. Độ nổi: viền, vầng sáng, bóng

Ở chủ đề tối, độ nổi = **bề mặt sáng hơn + viền + vầng sáng**; không bóng đen.

| Token | Cách làm |
|-------|----------|
| `elevation.0` | Phẳng, không viền |
| `elevation.1` | `bg.surface` + viền 1 pt `border.subtle` |
| `elevation.2` | `bg.raised` + viền 1 pt `border.subtle`, không bóng |
| `glow.ready` | Viền 1,5 pt `accent` ở 70% + nền thẻ gradient dọc (đỉnh `rgba(255,200,87,0.28)` về `bg.surface`). iOS thêm `shadowColor #FFC857, shadowOpacity 0.25, shadowRadius 16, shadowOffset {0,0}`. **Android không có bóng màu**: chỉ viền + gradient; không dùng `elevation` | (cập nhật 2026-11-30 theo duyệt F2: đỉnh gradient từ 0,12 lên 0,28)
| `glow.fab` | Như `glow.ready` cường độ 0,35; Android thêm một vòng tròn `LinearGradient`/xuyên tâm tĩnh nằm sau nút |
| `glow.type` | Vòng tròn gradient màu `type.<loại>.glow` sau hình hộp ở màn Mở/Khóa |

Gradient dùng `expo-linear-gradient` (xác nhận qua docs Expo): `<LinearGradient colors={[a, b]} start={{x:0,y:0}} end={{x:0,y:1}} locations={[0,1]} />`; `colors` cần ít nhất 2 màu và phải khai báo "inline" hoặc `as const` để TypeScript hiểu mảng không rỗng. Mặc định có dither giảm hiện tượng sọc màu. Vầng sáng "xuyên tâm" thật cần `react-native-svg` (`RadialGradient`) hoặc xếp vài vòng tròn mờ dần; chọn cách rẻ nhất, là ảnh PNG tĩnh nếu cần.

## 7. Độ mờ

| Token | Giá trị | Dùng cho |
|-------|---------|----------|
| `opacity.disabled` | 0,4 | Nút vô hiệu |
| `opacity.pressed` | 0,85 | Nhấn nhẹ cho thành phần không đổi màu |
| `opacity.hint` | 0,6 | "Chạm để bỏ qua" sau khi mờ dần |
| `opacity.skeleton` | 0,5 đến 0,9 | Khung chờ nhấp nháy nhẹ |

## 8. Chuyển động (token)

| Token | ms | Dùng cho |
|-------|----|----------|
| `motion.press` | 100 | Thu còn 97% khi nhấn |
| `motion.fast` | 150 | Đổi trạng thái nhỏ, mờ chéo nút |
| `motion.base` | 200 | Hộp thoại, chấm chỉ báo, thông báo ngắn |
| `motion.slow` | 300 | Tấm trượt, chuyển trang, thẻ đổi vị trí |
| `motion.reveal` | 1000 đến 2000 | Khóa/mở hộp |
| `motion.celebrate` | 2000 đến 3000 | Hiệu ứng chúc mừng |
| `motion.breathe` | chu kỳ 3000 | Nhịp "thở" thẻ `ready`, tối đa 3 thẻ |

| Đường cong | Giá trị |
|-----------|---------|
| `ease.enter` | `cubic-bezier(0, 0, 0.2, 1)` (giảm tốc, khi xuất hiện) |
| `ease.exit` | `cubic-bezier(0.4, 0, 1, 1)` (tăng tốc, khi biến mất) |
| `ease.standard` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `spring.soft` | lò xo nhẹ, độ cứng 180, giảm chấn 18 |

Cách dùng trong Reanimated (xác nhận qua docs): `withTiming(to, { duration, easing: Easing.bezier(x1, y1, x2, y2) })`; `withSpring(to, { stiffness: 180, damping: 18 })` (cấu hình lò xo vật lý dùng `stiffness`, `damping`, `mass`). Chi tiết: `motion.md`.

## 9. Biểu tượng

- Một họ nét tròn duy nhất, nét 1,75 đến 2 pt, cỡ 20/24/32. Đề xuất `@expo/vector-icons` (Ionicons) cho toàn bộ để đồng nhất; **không trộn** với `expo-symbols` (SF Symbols chỉ iOS).
- Tên đề xuất (kiểm tra tồn tại khi dựng): loại hộp `heart-outline`, `flag-outline`, `camera-outline`, `compass-outline`; `lock-closed-outline` (khóa), `sparkles-outline` (sẵn sàng mở), `archive-outline` (Lưu trữ), `trash-outline`, `add` (nút nổi), `chevron-back`, `close`, `warning-outline`, `checkmark-circle`, `notifications-outline`, `image-outline`, `star`/`star-outline`.
- Biểu tượng trang trí: `accessible={false}` / ẩn khỏi trình đọc. Biểu tượng mang nghĩa: có `accessibilityLabel`.
- Hình hộp thời gian: SVG/PNG tách lớp (tia sáng, thân, nắp, ổ khóa, đốm sao), xem `motion.md`.

## 10. Mẫu TypeScript đề xuất cho `src/theme/`

Chỉ là mẫu trong tài liệu, **chưa tạo tệp**; khi Implement tạo đúng các tệp dưới đây.

`src/theme/tokens.ts` (không đổi theo chủ đề):

```ts
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;

export const radius = { sm: 8, md: 12, card: 20, sheet: 28, full: 999 } as const;

export const fontFamily = {
  regular: 'BeVietnamPro_400Regular',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
} as const;

const make = (fontSize: number, lineHeight: number, family: string, letterSpacing = 0) =>
  ({ fontFamily: family, fontSize, lineHeight, letterSpacing }) as const;

export const type = {
  display: make(32, 44, fontFamily.bold, -0.2),
  title: make(24, 34, fontFamily.bold),
  heading: make(20, 28, fontFamily.semibold),
  body: make(16, 24, fontFamily.regular),
  bodyLg: make(17, 26, fontFamily.regular),
  bodyStrong: make(16, 24, fontFamily.semibold),
  label: make(14, 20, fontFamily.semibold, 0.1),
  caption: make(12, 16, fontFamily.regular, 0.2),
  countdownLg: { ...make(40, 48, fontFamily.bold), fontVariant: ['tabular-nums'] as const },
  countdownSm: { ...make(14, 20, fontFamily.semibold), fontVariant: ['tabular-nums'] as const },
} as const;

export const motion = {
  press: 100, fast: 150, base: 200, slow: 300,
  reveal: 1500, celebrate: 2500, breathe: 3000,
} as const;

// Dùng với Easing.bezier(...EASE.enter) trong Reanimated.
export const ease = {
  enter: [0, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  standard: [0.4, 0, 0.2, 1],
} as const;

export const spring = { soft: { stiffness: 180, damping: 18 } } as const;

export const opacity = { disabled: 0.4, pressed: 0.85, hint: 0.6, skeleton: [0.5, 0.9] } as const;

export const minTouch = 44;
export const maxFontScale = 1.3; // maxFontSizeMultiplier cho thẻ hộp và nút
```

`src/theme/themes.ts` (theo chủ đề; chủ đề sáng thêm sau bằng một đối tượng cùng khóa):

```ts
export type CapsuleType = 'emotion' | 'goal' | 'memory' | 'decision';

type TypeColor = { main: string; soft: string; glow: string };

export type Theme = {
  name: 'dark' | 'light';
  color: {
    bg: { base: string; surface: string; raised: string; scrim: string; photo: string };
    text: { primary: string; secondary: string; muted: string; disabled: string; onAccent: string };
    accent: { main: string; pressed: string; soft: string };
    border: { subtle: string; strong: string };
    focus: string;
    error: { main: string; soft: string };
    success: string;
    warning: { main: string; soft: string };
    type: Record<CapsuleType, TypeColor>;
  };
  // Chủ đề tối dùng viền + vầng sáng; chủ đề sáng sau này thay bằng bóng mềm.
  glow: { ready: { borderColor: string; gradientTop: string; ios: object } };
};

export const darkTheme: Theme = {
  name: 'dark',
  color: {
    bg: { base: '#0F1226', surface: '#1B1F3B', raised: '#262B52', scrim: 'rgba(5,6,16,0.72)', photo: '#000000' },
    text: { primary: '#F4F1FF', secondary: '#B9B6D6', muted: '#9490BD', disabled: '#6B6890', onAccent: '#0F1226' },
    accent: { main: '#FFC857', pressed: '#E6AE3C', soft: 'rgba(255,200,87,0.14)' },
    border: { subtle: 'rgba(255,255,255,0.08)', strong: '#6E73A8' },
    focus: '#FFC857',
    error: { main: '#FF8A80', soft: 'rgba(255,138,128,0.14)' },
    success: '#6EE7A8',
    warning: { main: '#FFB86B', soft: 'rgba(255,184,107,0.14)' },
    type: {
      emotion: { main: '#FF8FA3', soft: 'rgba(255,143,163,0.16)', glow: 'rgba(255,143,163,0.30)' },
      goal: { main: '#5EEAD4', soft: 'rgba(94,234,212,0.16)', glow: 'rgba(94,234,212,0.30)' },
      memory: { main: '#C4B5FD', soft: 'rgba(196,181,253,0.16)', glow: 'rgba(196,181,253,0.30)' },
      decision: { main: '#7DD3FC', soft: 'rgba(125,211,252,0.16)', glow: 'rgba(125,211,252,0.30)' },
    },
  },
  glow: {
    ready: {
      borderColor: 'rgba(255,200,87,0.70)',
      gradientTop: 'rgba(255,200,87,0.28)',
      // Chỉ iOS dùng; Android bỏ qua shadowColor nên không bao giờ thêm `elevation`.
      ios: { shadowColor: '#FFC857', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
    },
  },
};

export const themes = { dark: darkTheme } as const; // v1 chỉ có dark
```

`src/theme/useTheme.ts`:

```ts
import { darkTheme, type Theme } from './themes';

// V1: luôn trả về chủ đề tối (app.json cần "userInterfaceStyle": "dark").
// Về sau: đọc useColorScheme() hoặc lựa chọn của người dùng rồi trả themes[name].
export function useTheme(): Theme {
  return darkTheme;
}
```

Tên loại hiển thị và biểu tượng (`src/theme/capsule-types.ts`):

```ts
import type { CapsuleType } from './themes';

export const capsuleTypeMeta: Record<CapsuleType, { label: string; icon: string; reflection: 'yesno' | 'stars' | 'none' }> = {
  emotion: { label: 'Cảm xúc', icon: 'heart-outline', reflection: 'yesno' },
  goal: { label: 'Mục tiêu', icon: 'flag-outline', reflection: 'yesno' },
  memory: { label: 'Kỷ niệm', icon: 'camera-outline', reflection: 'none' },
  decision: { label: 'Quyết định', icon: 'compass-outline', reflection: 'stars' },
};
```

Ghi chú cấu hình:
- `app.json` hiện có `"userInterfaceStyle": "automatic"` và màu splash `#208AEF`: khi Implement đổi thành `"dark"`, màu splash `#0F1226`, bật `expo-system-ui` (đã có trong `package.json`) đặt `backgroundColor` gốc `#0F1226` để không nháy trắng; `StatusBar` kiểu `light`.
- Nên dùng `StyleSheet.create` bên trong thành phần có dùng `useTheme()` (hoặc hàm `createStyles(theme)` được `useMemo`); không tạo đối tượng style nội tuyến trong item của danh sách dài.

## 11. Nạp phông Be Vietnam Pro

Gói khuyến nghị (cài khi Implement, **không cài ở bước thiết kế**): `npx expo install @expo-google-fonts/be-vietnam-pro expo-font` (`expo-font` đã có). Docs `@expo-google-fonts` khuyến nghị **import từng kiểu chữ từ đường dẫn con** để bó không kéo cả 18 tệp; `useFonts` là cách duy nhất chạy trong Expo Go (flow Maestro hiện chạy qua Expo Go).

```tsx
// src/app/_layout.tsx (mẫu)
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { BeVietnamPro_400Regular } from '@expo-google-fonts/be-vietnam-pro/400Regular';
import { BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro/600SemiBold';
import { BeVietnamPro_700Bold } from '@expo-google-fonts/be-vietnam-pro/700Bold';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold });
  useEffect(() => { if (loaded || error) SplashScreen.hideAsync(); }, [loaded, error]);
  if (!loaded && !error) return null; // màn hình chờ (splash) vẫn hiện
  // ...
}
```

Khi chuyển sang development build, có thể đổi sang config plugin `expo-font` (nhúng phông lúc build, không trạng thái tải) theo rule `fonts-config-plugin` của `vercel-react-native-skills`; mẫu `useFonts` ở trên vẫn đúng cho Expo Go. Nếu phông lỗi (`error`), vẫn hiển thị app bằng phông hệ thống thay vì kẹt ở splash.

## 12. Lệch giữa hệ thiết kế Stitch và `design-rules.md` (theo `design-rules.md`)

Đọc lại bằng `list_design_systems` ngày 2026-11-30. `designMd` của hệ Stitch trống; `styleGuidelines` khớp `design-rules.md` (lề 20, khoảng cột 12, thẻ `#1B1F3B`, tấm `#262B52`, nút chính cao 52 bo 12). Phần `manifestJson` (token máy đọc) lệch:

| Mục | Stitch (`manifestJson`) | `design-rules.md` (dùng) |
|-----|-------------------------|--------------------------|
| Bề mặt thẻ / tấm | `#1b1e33` / `#26293e` | `#1B1F3B` / `#262B52` |
| Chữ chính | `on_surface #dfe0fd` | `#F4F1FF` |
| Chữ phụ | `on_surface_variant #d3c5b0` (be ấm) | `#B9B6D6` (tím nhạt). Đây là nguyên nhân chữ phụ ở ảnh Stitch ngả be |
| Viền mạnh | `outline #9b8f7c` (be) | `#6E73A8` |
| Lỗi | `error #ffb4ab` | `#FF8A80` |
| Cỡ chữ | `headline-lg 30/40`, `headline-md 22/32`, `headline-sm 18/26`, `body-md 14/21`, `label-lg 15/22`, `label-md 13/18`, `label-sm 11/16` | `display 32/44`, `title 24/34`, `heading 20/28`, `label 14/20`, `caption 12/16` |
| Bo góc | chỉ `DEFAULT 8px` | `sm 8`, `md 12`, `card 20`, `sheet 28` |
| Không có trong Stitch | màu 4 loại hộp, vầng sáng, chuyển động | xem mục 2, 6, 8 |

Giống nhau: nền `#0F1226`, màu nhấn `#FFC857`, phông Be Vietnam Pro, `body-lg 16/24`, lề 20, `space-xs..xl` (4, 8, 12, 16, 20).
