# Hoạt ảnh và phản hồi rung

Nguồn: `design/design-rules.md` mục 2.7 và 6; mục "Hoạt ảnh & phản hồi" trong từng `design/screens/*.md`. API đã đối chiếu qua docs Reanimated hiện hành (Context7, 2026-11-30); dự án dùng Reanimated 4.7.1 + `react-native-worklets` 0.13 và **bật React Compiler**.

Thuật ngữ: *worklet* là hàm chạy trên luồng giao diện (UI thread) để hoạt ảnh không phụ thuộc luồng JavaScript; *shared value* là giá trị dùng chung giữa hai luồng; *giảm chuyển động* là cài đặt trợ năng của hệ điều hành.

## 1. Quy tắc

1. Chỉ làm động `transform` (`translateX/Y`, `scale`, `rotate`) và `opacity`. Không `width`, `height`, `top`, `left`, `margin`, `padding`.
2. Dùng `.get()` / `.set()` thay cho `.value` (React Compiler): `sv.set(withTiming(1, cfg))`, `sv.get()`.
3. Thời lượng và đường cong chỉ lấy từ token (`motion.*`, `ease.*`, `spring.soft` trong `tokens.md`); không số rời.
4. Mục tiêu 60 FPS: không bóng nặng, không `expo-blur` trên lớp hạt; hạt <= 40 (chúc mừng) hoặc <= 20 (các biến thể khác), giảm một nửa trên máy yếu.
5. Không nhấp nháy quá 3 lần mỗi giây; chữ trên hiệu ứng vẫn tương phản 4,5:1.
6. Mọi hoạt ảnh lớn **có phương án giảm chuyển động** (mục 2) và **có thể bỏ qua** (chạm bất kỳ đâu + nút ẩn "Bỏ qua hoạt ảnh").
7. Không làm động danh sách dài, trừ `transform`/`opacity` của từng item.
8. Dọn dẹp: huỷ hoạt ảnh khi bỏ qua (`cancelAnimation`) và khi gỡ màn hình; không để `setTimeout` chạy sau khi thoát.

## 2. Giảm chuyển động

Reanimated cho hai tầng (đã xác nhận qua docs):

- `useReducedMotion()` trả về `boolean` **đọc một lần lúc ứng dụng khởi động** (đổi cài đặt giữa chừng không render lại), đọc đồng bộ. Dùng để **chọn nhánh giao diện** (tĩnh hay động).
- Tùy chọn `reduceMotion` của `withTiming`/`withSpring`/`withRepeat`/`withDelay` (mặc định `ReduceMotion.System`): khi bật giảm chuyển động, `withTiming`/`withSpring` nhảy ngay tới `toValue`; `withRepeat` vô hạn không chạy. Giữ mặc định `System` cho trang trí; đặt `ReduceMotion.Never` **chỉ** cho mờ chéo cần thiết (150 ms) nếu muốn vẫn có.

```tsx
import { useReducedMotion } from 'react-native-reanimated';

function useMotionPreference() {
  const reduce = useReducedMotion();
  return { reduce };
}
```

Bảng nhánh giảm chuyển động (theo từng màn):

| Hoạt ảnh | Khi bật giảm chuyển động |
|----------|--------------------------|
| Nhịp "thở" thẻ `ready` | Bỏ; viền vàng cố định |
| Nhấn thu 97% | Giữ đổi màu `accent.pressed`, bỏ thu |
| Lò xo (nảy) | Bỏ; mờ chéo 150 ms |
| Thị sai ở giới thiệu | Bỏ; trang chuyển bằng mờ chéo |
| Khóa hộp | Hộp mờ chéo từ mở sang đóng + ổ khóa hiện ra, tổng ~600 ms; vẫn có chữ "Hộp đã được khóa"; không rung mạnh |
| Mở hộp | Mờ chéo hộp đóng sang nội dung, ~300 ms |
| Ăn mừng | Không hạt/pháo giấy; biểu tượng tĩnh + lời nhắn ~1,5 s, vẫn chạm để bỏ qua |
| Tấm trượt, hộp thoại, toast | Chỉ mờ (`motion.fast`), không trượt/thu |
| Khung chờ nhấp nháy | Tĩnh ở `opacity` 0,7 |

## 3. Mẫu cơ bản

```tsx
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, withSpring,
} from 'react-native-reanimated';
import { ease, motion, spring } from '@/theme/tokens';

// Nhấn: thu 97% / motion.press
const scale = useSharedValue(1);
const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
const onPressIn = () => scale.set(withTiming(0.97, { duration: motion.press }));
const onPressOut = () => scale.set(withTiming(1, { duration: motion.press }));

// Xuất hiện: mờ + trượt lên 12pt, ease.enter
const enter = useSharedValue(0);
const enterStyle = useAnimatedStyle(() => ({
  opacity: enter.get(),
  transform: [{ translateY: (1 - enter.get()) * 12 }],
}));
enter.set(withTiming(1, { duration: motion.base, easing: Easing.bezier(...ease.enter) }));

// Nhịp "thở": chỉ độ sáng viền (opacity của lớp viền), chu kỳ 3000 ms, vô hạn, đảo chiều
const glow = useSharedValue(0.6);
glow.set(withRepeat(withTiming(1, { duration: motion.breathe / 2, easing: Easing.inOut(Easing.quad) }), -1, true));
const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() })); // lớp viền vàng riêng

// Lò xo nhẹ
scale.set(withSpring(1, spring.soft));
```

Ghi chú: `withRepeat(anim, numberOfReps, reverse)`: số lần <= 0 nghĩa là lặp vô hạn; `reverse` chỉ có tác dụng với `withTiming`/`withSpring`, không với `withSequence`. Các hàm gọi lại (`callback`) tự động thành worklet; chuyển về luồng JS (điều hướng, rung) bằng `scheduleOnRN(fn, ...args)` từ `react-native-worklets` (đã xác nhận qua docs: thay cho `runOnJS` đã bị bỏ; `fn` phải khai báo ở phạm vi luồng JS, tức thân component hoặc phạm vi module, không khai báo bên trong callback hoạt ảnh). Mẫu `Easing.bezier(...ease.enter)` yêu cầu `ease` khai báo `as const`.

Chỉ cho tối đa 3 thẻ `ready` đầu có `breathing={true}` (quy tắc `home.md`); các thẻ còn lại chỉ viền tĩnh.

## 4. Hoạt ảnh theo màn hình

### 4.1 Khóa hộp (`lock-animation`)
- Đang lưu: nắp hộp mở sẵn, ánh sáng nhẹ nhấp nhô (opacity), vòng quay cạnh "Đang lưu hộp...". Tối thiểu 400 ms dù lưu nhanh.
- Chỉ chạy **sau khi lưu thành công**, tổng 1 đến 1,5 s: (1) nắp hạ xuống 500 ms (`rotateX` quanh bản lề, đường cong tăng tốc cuối: `Easing.bezier(...ease.exit)`); (2) ổ khóa khép bằng lò xo nhỏ 300 ms (scale 0,8 -> 1 + `translateY`); (3) chữ "Hộp đã được khóa" mờ vào 300 ms; (4) giữ 300 ms rồi về Màn hình Chính (mờ chéo 250 ms).
- Rung: nhịp chắc khi nắp chạm đáy (`impactAsync(Heavy)`), nhịp nhẹ khi ổ khóa khép (`impactAsync(Light)`), cách ~300 ms.
- `withSequence`/`withDelay` để xếp chuỗi; bước (4) gọi điều hướng qua callback.

### 4.2 Mở hộp (`open-capsule`)
- Hộp mang màu loại, nắp bật mở (`rotateX`), ánh sáng tỏa (scale + opacity của lớp tia sáng, `glow.type`), hạt sao trôi; 1 đến 2 s (`motion.reveal`). Chạm bỏ qua. Sau đó mờ chéo sang nội dung (`motion.base`).
- Rung: một nhịp vừa (`impactAsync(Medium)`) khi nắp bật.

### 4.3 Hiệu ứng ăn mừng (`celebration`), 4 biến thể 2 đến 3 s
Chung: vào 400 ms, giữ, ra 300 ms; sau đó mờ chéo 250 ms sang Chi tiết; nền gradient nhẹ; lời nhắn `type.display`; "Chạm để bỏ qua" mờ sau ~1 s; lớp bắt chạm toàn màn hình; trình đọc màn hình đọc lời nhắn ngay (`accessibilityLiveRegion="assertive"`) và có nút ẩn "Tiếp tục".

| Biến thể | Thời lượng | Hiệu ứng | Biểu tượng | Màu | Rung |
|----------|-----------|----------|------------|-----|------|
| Chúc mừng | 2,8 s | <= 40 mảnh pháo giấy bắn từ giữa lên rồi rơi (mỗi mảnh `View` nhỏ: `translateX/Y`, `rotate`, `opacity` theo tham số riêng, **không ảnh**); biểu tượng phóng 0 -> 100% bằng `spring.soft` | Cúp / ngôi sao | vàng + 4 màu loại + trắng | `notificationAsync(Success)` lúc bắn |
| Trung tính | 2,2 s | <= 20 đốm sáng nhẹ trôi lên, mờ dần | Cân bằng / bàn tay | `#B9B6D6` + `#7DD3FC` | `impactAsync(Light)` |
| Động viên | 2,6 s | Ánh sáng ấm lan từ dưới lên, cánh hoa/lá rơi chậm (<= 20) | Trái tim / bàn tay ôm; **trái tim hồng đào `#FF8FA3`** | `#FFB86B` + `#FF8FA3`; **không đỏ, không dấu x** | `impactAsync(Light)` rất nhẹ; **không** dùng `Error` |
| Hoài niệm | 2,8 s | Ánh sáng vàng ấm lan nhẹ, hạt bụi sáng trôi chậm như đèn cũ | Ảnh/ngôi sao ấm | `#FFD98A` + `#FFB86B` | `impactAsync(Light)` |

Dựng hạt: mảng tham số tạo sẵn một lần (`useMemo`/ngoài render), mỗi hạt một component `memo` với một `useSharedValue` tiến độ 0 -> 1 từ **một** đồng hồ; hoặc một shared value tiến độ chung và mỗi hạt suy ra vị trí (rẻ hơn). Mọi hạt phải huỷ khi bỏ qua. Biến thể "Chúc mừng" cho trình đọc màn hình kéo dài tới 4 s hoặc chờ đọc xong (đề xuất trong `celebration.md`).

### 4.4 Chuyển màn và lớp phủ
- Chuyển màn: dùng hoạt ảnh gốc của Expo Router/React Navigation (`animation: 'slide_from_right'` hoặc `fade`), `motion.slow` (300 ms). Từ ăn mừng sang Chi tiết: mờ chéo 250 ms (`animation: 'fade'`).
- Tấm trượt đáy: 300 ms `ease.enter`; hộp thoại: 200 ms mờ + thu 96% -> 100%; toast: 200 ms trượt 12 pt + mờ.
- Giới thiệu 4 trang: vuốt ngang; hình minh họa thị sai nhẹ (dịch chậm hơn chữ ~20%), chấm chỉ báo giãn `scaleX`; nút "Tiếp" <-> "Bắt đầu" mờ chéo 150 ms.
- Thẻ mới vào Màn hình Chính: `spring.soft` (nhấn mạnh); thẻ đổi vị trí: `motion.slow` (`transform`).
- Đổi `locked` -> `ready` (đúng giờ): mờ chéo "5:30:45" -> "Sẵn sàng mở" `motion.fast`, bật viền + nhịp thở.

## 5. Phản hồi rung (`expo-haptics`)

Gói `expo-haptics` đã có trong `package.json` (~58.0.8). API (đã xác nhận qua docs Expo): `Haptics.selectionAsync()`; `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.{Light, Medium, Heavy, Rigid, Soft})`; `Haptics.notificationAsync(Haptics.NotificationFeedbackType.{Success, Warning, Error})`; đều trả `Promise<void>`, chạy được cả Android, iOS, web. Android cần quyền `VIBRATE` (thêm tự động).

| Điểm | Gọi |
|------|-----|
| Chọn thẻ loại, sao, Có/Không, chip thời điểm | `selectionAsync()` |
| Xác nhận quan trọng (mở hộp bắt đầu, đã nhập hợp lệ rồi "Xem trước") | `impactAsync(Medium)` |
| Khóa hộp (nắp chạm đáy) | `impactAsync(Heavy)`; ổ khóa khép `impactAsync(Light)` |
| Kết quả tốt (chúc mừng) | `notificationAsync(Success)` |
| Trung tính, hoài niệm, động viên | `impactAsync(Light)` (động viên: nhẹ nhất; không `Error`) |
| Lỗi kiểm tra | **không rung** (tránh gây căng thẳng); chỉ hiện lỗi |

Không rung khi cuộn hay gõ chữ. Bọc trong một hàm `haptic.*` (`src/lib/haptics.ts`) nuốt lỗi (`.catch(() => {})`) và tôn trọng cài đặt hệ điều hành. Khi chạy test, mock `expo-haptics`.
