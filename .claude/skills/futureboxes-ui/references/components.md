# Thành phần dùng chung

Nguồn: `design/design-rules.md` mục 4 và 5, `design/screens/README.md` mục "Thành phần dùng chung". Token dùng ở đây nằm trong `tokens.md`. Đặt thành phần ở `src/components/` (ngoài `src/app/`), mỗi thành phần một tệp, xuất qua `src/components/index.ts`; thành phần chỉ nhận `props`, không tự đọc cơ sở dữ liệu (logic nghiệp vụ thuộc agent-react).

Quy ước chung cho **mọi** thành phần tương tác:
- Vùng chạm >= 44x44 pt (nút chính 48 đến 52 pt). Hình nhỏ hơn thì mở rộng bằng `hitSlop` hoặc đệm.
- Khoảng cách giữa hai vùng chạm kề nhau >= 8 pt.
- Dùng `Pressable` (không `Touchable*`), có `accessibilityRole`, `accessibilityLabel`, `accessibilityState` (`disabled`, `selected`, `busy`).
- 5 trạng thái: mặc định, nhấn, vô hiệu, đang tải, tiêu điểm (vòng 2 pt `color.focus` cách 2 pt, cho bàn phím/công tắc).
- Nhấn: thu 97% trong `motion.press` (100 ms) hoặc đổi màu; **vô hiệu** dùng `opacity.disabled` và `accessibilityState={{ disabled: true }}`.
- Chữ trong thẻ hộp, nút: `maxFontSizeMultiplier={1.3}`. Nút nhiều chữ cho phép xuống dòng và tăng chiều cao thay vì cắt.
- Biểu tượng trang trí: ẩn khỏi trình đọc màn hình.
- Phản hồi nhấn bằng GestureDetector (UI thread) là tối ưu theo `vercel-react-native-skills`; Gesture Handler 3.x dùng hook (`useTapGesture`, `GestureDetector`), **tra Context7 trước khi dùng**. Mẫu nền chấp nhận được: `Pressable` + shared value.

## 1. Thẻ hộp `CapsuleCard`

Dùng ở: Màn hình Chính (lưới 2 cột). Props: `{ type: CapsuleType; status: 'locked' | 'ready'; countdownText?: string; onPress: () => void; breathing?: boolean }`. Không nhận văn bản hay ảnh của hộp.

| Mục | Quy cách |
|-----|----------|
| Kích thước | Vuông co giãn, rộng `(W - 2*20 - 12) / 2`, cao tối thiểu 128, `radius.card`, đệm `space.4` |
| Nội dung | Vòng biểu tượng loại 40 pt (`type.<loại>.soft`, nét màu loại) -> tên loại (`type.label`, `text.secondary`, ví dụ "Cảm xúc") -> dòng trạng thái ở đáy |
| `locked` | `elevation.1`; ổ khóa nhỏ 14 pt ở góc trên phải; đếm ngược `type.countdown.sm` `text.primary` (tối đa 2 dòng: "3 ngày" / "5 giờ 30 phút", hoặc "5:30:45") |
| `ready` | `glow.ready` (viền vàng 1,5 pt, gradient đỉnh, iOS thêm bóng vàng); biểu tượng `sparkles-outline` `accent` ở góc trên phải; nhãn "Sẵn sàng mở" chữ `accent` trên nền `accent.soft`; nhịp "thở" chỉ độ sáng viền, tối đa 3 thẻ đầu |
| Nhấn | Thu 97% / 100 ms |
| Khung chờ | Ô `bg.surface` cùng kích thước, `opacity.skeleton` |
| Trợ năng | `role=button`. `locked`: "Hộp Mục tiêu, đang khóa, còn 3 ngày 5 giờ 30 phút. Chạm để xem ngày giờ mở." `ready`: "Hộp Mục tiêu, sẵn sàng mở. Chạm để mở." **Không** chứa văn bản hộp. Đếm ngược cập nhật nhãn mỗi phút (không đọc từng giây) |
| Cỡ chữ lớn | Giới hạn 130%; thẻ tăng chiều cao, lưới vẫn 2 cột |

Ảnh Stitch `home.png` đúng bố cục thẻ; lưu ý tên loại hiện "Cảm xúc" (không có chữ "Hộp") trên thẻ Màn hình Chính.

## 2. Dòng hộp Lưu trữ `ArchiveRow` (vuốt xóa)

Props: `{ type; createdAt; openedAt; answerLabel?: string; preview: string; onPress; onDelete }`. Dùng `ReanimatedSwipeable` của `react-native-gesture-handler/ReanimatedSwipeable` với `renderRightActions` (xác nhận qua docs v3), bọc trong `GestureHandlerRootView` ở gốc ứng dụng.

| Mục | Quy cách |
|-----|----------|
| Giao diện | Thẻ ngang `elevation.1`, `radius.card`, đệm 16 |
| Hàng 1 | Vòng biểu tượng 32 pt + "Hộp [Loại]" (`type.label`) + chip câu trả lời bên phải ("Có", "Không", "4/5"; nền `type.<loại>.soft`, chữ màu loại, `radius.sm`); Kỷ niệm không chip |
| Hàng 2 | "Tạo ngày 29/11/2026 · Mở ngày 29/11/2027" (`type.caption`, `text.muted`) |
| Hàng 3 | Xem nhanh tối đa 2 dòng (`type.body`, `text.secondary`, `numberOfLines={2}`) |
| Vuốt trái | Lộ nút "Xóa" (nền `error.soft`, chữ + biểu tượng thùng rác `error`) rộng >= 88 pt; thu nhỏ biểu tượng theo `progress`; **mở hộp thoại xác nhận**, không xóa ngay |
| Trợ năng | Nhãn gộp: "Hộp Mục tiêu. Tạo ngày 29/11/2026. Mở ngày 29/11/2027. Câu trả lời: Có. [xem nhanh]. Chạm để xem chi tiết."; hành động tùy chỉnh `accessibilityActions` ("Xóa") vì cử chỉ vuốt cần cách thay thế |
| Danh sách | `FlatList`/`FlashList` với `renderItem` đã `memo`, khoá ổn định; không tạo style nội tuyến |

## 3. Nút `Button`

Props: `{ variant: 'primary' | 'secondary' | 'text' | 'danger'; label: string; onPress; loading?: boolean; disabled?: boolean; icon?: IconName; size?: 'lg' | 'md'; fullWidth?: boolean }`.

| Biến thể | Giao diện | Nhấn | Dùng cho |
|----------|-----------|------|----------|
| `primary` | Cao 52 (`lg`), `radius.md`, nền `accent`, chữ `text.onAccent` 16/600 | `accent.pressed` + thu 97% | "Tiếp tục", "Xem trước", "Khóa hộp", "Hoàn tất", "Bắt đầu", "Tạo hộp", "Mở hộp", "Thử lại" |
| `secondary` | Cao 52 (hoặc 44 `md` cạnh nút chính trong hộp thoại), nền trong suốt, viền 1,5 pt `border.strong`, chữ `text.primary` | nền `bg.raised` | "Sửa", "Hủy", "Ở lại", "Đóng" |
| `text` | Không nền, chữ `accent` `type.label`, vùng chạm 44 | `opacity.pressed` | "Đổi", "Bỏ qua", "Mở Cài đặt" |
| `danger` | Nền `error.soft`, viền 1,5 pt `error`, chữ `error`, **kèm biểu tượng thùng rác**; không đỏ đặc | viền đậm hơn | "Xóa", "Xóa hộp", "Bỏ" |

- Vô hiệu: `opacity.disabled`. Đang tải: vòng quay (`ActivityIndicator`, màu `onAccent`) thay chữ, **giữ nguyên kích thước**, `accessibilityState.busy`, bỏ qua lần chạm tiếp.
- Hai nút đáy màn hình: nút chính chiếm phần lớn bề rộng, nút phụ bên trái; cố định ở đáy trên vùng an toàn (`useSafeAreaInsets()`), nội dung cuộn phía trên.
- Hộp thoại: phụ trái, chính/nguy hiểm phải, cách nhau 12; xếp dọc (chính trên) khi chữ lớn.
- Nhãn trợ năng mặc định = `label`; nút biểu tượng bắt buộc có nhãn rõ ("Quay lại", "Đóng", "Bỏ ảnh 1").

## 4. Nút nổi `FabAdd`

Chỉ ở Màn hình Chính **khi có hộp** (trạng thái trống dùng nút "Tạo hộp" thay thế). 56x56, `radius.full`, nền `accent`, dấu cộng 28 pt `text.onAccent` nét 2 pt, `glow.fab` (iOS bóng vàng 0,35; Android: một vòng tròn gradient tĩnh phía sau, **không** `elevation`). Góc dưới phải cách mép 20 và trên vùng an toàn. Nhãn trợ năng "Tạo hộp". Nhấn thu 97%. Props: `{ onPress }`. Không che thẻ cuối: danh sách cần `contentContainerStyle.paddingBottom` >= 56 + 20 + 16.

## 5. Ô nhập có bộ đếm `TextField`

Props: `{ label: string; required?: boolean; value; onChangeText; maxLength: number; placeholder?; multiline?; error?: string; helperText?: string }`.

| Mục | Quy cách |
|-----|----------|
| Nhãn | `type.label` phía trên; bắt buộc: dấu `*` màu `accent` (và nhãn trợ năng có chữ "Bắt buộc") |
| Ô | Nền `bg.surface`, viền 1,5 pt `border.strong`, `radius.md`, đệm 16, chữ `type.body` `text.primary`, giữ chỗ `text.muted`; ô nhiều dòng tối thiểu cao 160, tự co dãn, cuộn được |
| Bộ đếm | "X/N" canh phải **dưới ô** (`type.caption`, `text.muted`) |
| Tiêu điểm | Viền 2 pt `focus` |
| Cảnh báo (>= 1900/2000) | Bộ đếm `warning` |
| Lỗi | Viền 1,5 pt `error`; dòng lỗi dưới ô: biểu tượng `warning-outline` + chữ `error` (`type.caption`), `accessibilityLiveRegion="polite"` |
| Trợ năng | `accessibilityLabel`: "Nội dung. Bắt buộc. Tối đa 2000 ký tự."; `accessibilityValue.text`: "Đã nhập 120 trên 2000 ký tự" (cập nhật thưa, không mỗi phím) |
| Bàn phím | Bọc `KeyboardAvoidingView`/`KeyboardAwareScrollView`; nút đáy không bị che |
| Dán quá giới hạn | Cắt bớt và hiện thông báo "Đã cắt bớt phần vượt quá 2000 ký tự" |

Ảnh Stitch đặt bộ đếm "0/200" **trong** ô; làm theo mô tả: dưới ô.

## 6. Chip loại `TypeChip` và thẻ chọn `SelectCard`

`TypeChip`: viên thuốc `radius.full`, nền `type.<loại>.soft`, biểu tượng + tên loại (chữ màu loại hoặc `text.primary`, kèm biểu tượng); dùng cho nhãn loại nhỏ. Props `{ type }`.

`SelectCard` (nhóm lựa chọn đơn: thẻ loại hộp, nút "Có"/"Không", sao, chip "1 tuần/1 tháng/1 năm"): thẻ `elevation.1`, `radius.card`. **Đã chọn**: viền 2 pt màu loại (hoặc `accent` khi không có loại), nền `bg.raised`, dấu tích đầy (`checkmark-circle`) ở góc (khác vòng rỗng, không chỉ dựa vào màu); lò xo `spring.soft` phóng nhẹ. Props: `{ selected: boolean; onSelect; accentColor?; children }`. Trợ năng: `role=radio` (`accessibilityRole="radio"`) trong nhóm `radiogroup`, `accessibilityState.checked`; nhãn "Cảm xúc. Ghi lại cảm xúc, suy nghĩ hiện tại. Tự đánh giá: Có hoặc Không. Chưa chọn". Chip chọn nhanh `radius.full`, cao 48.

## 7. Nút Có/Không `YesNoChoice` và thang sao `StarRating`

`YesNoChoice`: hai `SelectCard` lớn cạnh nhau (cao >= 96), chữ "Có"/"Không" `type.title`; nằm thấp, tầm ngón cái. Không dùng chữ hay màu đúng/sai ở bước này. Nhãn: "Có, chưa chọn" / "Có, đã chọn".

`StarRating` (Quyết định, 1 đến 5): 5 sao, mỗi sao vùng chạm >= 48x48 cách 8; sao đã chọn tô đầy `type.decision`, chưa chọn viền (`star-outline`) và **kèm số** 1 đến 5 bên dưới; hai đầu có chữ "Thấp nhất"/"Cao nhất" (`type.caption`). Chọn sao n thì tô từ 1 đến n. Trợ năng: `role=adjustable` hoặc 5 radio, nhãn "1 trên 5" ... "5 trên 5", nhãn nhóm "Chấm điểm từ 1 đến 5". Props: `{ value?: 1|2|3|4|5; onChange; readOnly? }` (`readOnly` dùng ở Chi tiết, nhãn "4 trên 5 sao").

## 8. Hộp thoại xác nhận `ConfirmDialog`

Props: `{ title; message?; icon?: 'lock'|'trash'; secondary: { label; onPress }; primary: { label; onPress; destructive?: boolean } }`. Giữa màn hình, rộng tối đa 320, `bg.raised`, `radius.card`, đệm 24, viền `border.subtle`; nền sau `bg.scrim`. Tiêu đề `type.heading`, nội dung `type.body` `text.secondary`, hai nút cách 12 (phụ trái, chính/nguy hiểm phải; xếp dọc khi chữ lớn). Vào bằng mờ + thu 96% -> 100% trong `motion.base` (`ease.enter`). Đóng khi chạm ngoài **chỉ khi** là hành động an toàn (không phải xóa/khóa); phím quay lại Android = nút phụ. Trợ năng: `accessibilityViewIsModal`, tiêu điểm vào tiêu đề khi mở, trả tiêu điểm khi đóng. Hộp thoại có 3 phiên bản: "Bỏ hộp đang soạn?" ("Ở lại" / "Bỏ"), "Khóa hộp này?" ("Hủy" / "Khóa"), "Xóa hộp này?" ("Hủy" / "Xóa", nguy hiểm).

## 9. Tấm trượt đáy `BottomSheet`

`bg.raised`, `radius.sheet` hai góc trên, viền trên `border.subtle`, tay nắm 40x4 `border.strong` cách đỉnh 8, đệm 24, `bg.scrim` phía sau, vùng an toàn dưới. Vào: trượt lên 300 ms (`ease.enter`) + scrim mờ dần; ra: `ease.exit`. Đóng bằng nút, chạm ngoài, kéo xuống, phím quay lại. Trợ năng: `accessibilityViewIsModal`, tiêu đề là tiêu đề đầu tiên, thao tác "Đóng" có nhãn. Dùng cho: tấm hộp đang khóa, chọn thời điểm mở, giải thích quyền thông báo. Cách dựng (route modal `formSheet`/`transparentModal` hay tự viết): chọn lúc Implement sau khi tra docs Expo Router v58; ưu tiên điều hướng gốc theo `navigation-native-navigators`.

## 10. Thông báo ngắn `Toast` và biểu ngữ `Banner`

`Toast`: nổi ở đáy (trên vùng an toàn, cách đáy 24), `bg.raised`, `radius.md`, viền `border.subtle`, biểu tượng + 1 đến 2 dòng `type.body`; tự ẩn sau 4 giây; có thể kèm nút chữ ("Thử lại"). Vào: trượt lên 12 pt + mờ trong 200 ms `ease.enter`. Trợ năng: `accessibilityLiveRegion="polite"` (Android) và `AccessibilityInfo.announceForAccessibility` (iOS). Một lúc một toast, cái mới thay cái cũ. Nếu có nút hành động thì không tự ẩn dưới 6 giây (đề xuất, hỏi người dùng nếu cần). Props: `{ message; icon?; actionLabel?; onAction?; duration? }`.

`Banner`: dải `radius.md`, đệm 12, biểu tượng + chữ + nút chữ + nút đóng (x) 44 pt. Thông tin (bật thông báo): nền `accent.soft`, viền `accent` 40%. Lỗi: nền `error.soft`, viền `error` 40%, biểu tượng cảnh báo. Nằm lại cho đến khi đóng/thử lại. Props: `{ tone: 'info' | 'error'; message; actionLabel?; onAction?; onDismiss? }`.

## 11. Trạng thái trống `EmptyState`, đang tải `Skeleton`, lỗi `ErrorState`

- `EmptyState`: hình hộp minh họa 160 đến 200 pt (hộp đóng, ánh sao mờ), dòng chính `type.title` căn giữa, dòng phụ `type.body` `text.secondary`, một nút chính. Màn Chính: "Tạo hộp thời gian đầu tiên" + "Viết một lời nhắn cho chính bạn trong tương lai." + "Tạo hộp"; Lưu trữ: "Chưa có hộp nào được mở" + "Hộp sẽ xuất hiện ở đây sau khi bạn mở." + "Tạo hộp thời gian". Hình minh họa ẩn khỏi trình đọc; vào nhẹ (mờ + trượt 12 pt), có nhánh giảm chuyển động.
- `Skeleton`: ô `bg.surface` đúng kích thước thành phần thật, `opacity` 0,5 <-> 0,9 chu kỳ ~1,4 s (`withRepeat(withTiming(...), -1, true)`). Không vòng quay toàn màn hình; trình đọc màn hình: một nhãn "Đang tải" cho cả khối.
- `ErrorState`: biểu tượng (hộp nứt hoặc `warning-outline`) + câu lỗi `type.heading` + dòng giải thích `type.body` + nút "Thử lại"; giọng trấn an ("Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại."). Thông báo lỗi dùng `accessibilityRole="alert"`.

## 12. Thanh tiêu đề `ScreenHeader`

Cao 56 + vùng an toàn trên, nền trong suốt trên `bg.base`, không đường kẻ. Props: `{ title?: string; variant: 'root' | 'back'; onBack?; trailing?: ReactNode }`.
- `root` (Chính): "FutureBoxes" `type.title` bên trái; nút "Lưu trữ" bên phải (biểu tượng `archive-outline` + chữ, vùng chạm 44).
- `back`: nút "<" (`chevron-back`, 44x44, nhãn "Quay lại") bên trái, tiêu đề `type.heading` canh **trái** (nhất quán mọi màn); **không** nút nào khác bên phải trừ khi tệp mô tả. Lưu ý `capsule-detail`: thanh trên chỉ có "<" và tiêu đề "Chi tiết hộp" (không phải "Lưu trữ").
- Tiêu đề là `accessibilityRole="header"`. Nếu dùng Expo Router `Stack`, ẩn tiêu đề gốc (`headerShown: false`) và dùng thành phần này để nhất quán, hoặc cấu hình `headerStyle`/`headerTintColor` theo token (chọn một cách, không trộn).

## 13. Đếm ngược `CountdownText`

Props: `{ remainingMs: number; size: 'sm' | 'lg'; layout?: 'stacked' | 'inline' }`. Định dạng từ hàm thuần `formatCountdown(ms)` (đặt ở `src/lib/`, có test): từ 1 ngày trở lên "3 ngày 5 giờ 30 phút"; dưới 1 ngày "5:30:45"; đến giờ: "Sẵn sàng mở". Một đồng hồ chung (mỗi giây) cho toàn app, không mỗi thẻ một `setInterval`. Chữ số đều độ rộng; số đổi **không** có hoạt ảnh. Chuỗi dài nhất "3650 ngày 0 giờ 0 phút". Trợ năng: nhãn gộp cập nhật mỗi phút (xem `CapsuleCard`).

## 14. Hộp thời gian `CapsuleBox` (hình minh họa tách lớp)

Props: `{ type?: CapsuleType; state: 'closed' | 'open' | 'locked'; size: number; animated?: boolean }`. 5 lớp xuất sẵn: (1) tia sáng/ánh sáng nền, (2) thân, (3) nắp (xoay quanh bản lề phía sau), (4) ổ khóa/khóa cài, (5) đốm sao. Thân `bg.raised` viền sáng nhẹ, ổ khóa `accent`, viền và vầng sáng màu loại (`glow.type`). Không chứa chữ hay ảnh chụp giao diện. Dùng ở: giới thiệu, khóa, mở, ăn mừng, trạng thái trống. Hoạt ảnh: `motion.md`. Ẩn khỏi trình đọc màn hình.

## 15. Chấm chỉ báo trang `PageDots` và ảnh thu nhỏ `PhotoThumb`

`PageDots`: chấm 8 pt `border.strong`; chấm hiện tại giãn thành 24x8 `accent` (khác kích thước), `motion.base`; nhãn "Trang 2 trên 4". Chỉ làm động `transform: scaleX` (không đổi `width`).

`PhotoThumb`: vuông 88 đến 104 pt, `radius.sm`, dùng `expo-image` (cache, `contentFit="cover"`); dấu x ở góc: vòng 24 pt mờ nhưng vùng chạm 44 (`hitSlop`), nhãn "Bỏ ảnh 1"; chạm ảnh mở trình xem ("Ảnh 1 trên 3, chạm để xem lớn"). Lỗi: ô `bg.surface` + biểu tượng ảnh vỡ + "Không tải được ảnh". Danh sách ảnh dài (tối đa 3 nên không cần ảo hóa).

## 16. Gợi ý bỏ qua `SkipHint`

"Chạm để bỏ qua" `type.caption` `text.secondary`, hiện ở đáy các màn hiệu ứng, mờ dần xuống `opacity.hint` sau ~1 s; không viết HOA (ảnh Stitch có chỗ viết hoa: bỏ qua). Lớp bắt chạm toàn màn hình phía trên; nút ẩn "Bỏ qua hoạt ảnh" cho trình đọc màn hình và công tắc.
