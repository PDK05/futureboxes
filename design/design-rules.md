# Quy tắc thiết kế FutureBoxes: Phong cách "Đêm sao thư thả"

Bước 2.3. Người dùng đã duyệt Phong cách 1 (chủ đề tối), **không pha trộn chi tiết của phương án khác** (ví dụ không dùng con dấu sáp của Phong cách 2). Tài liệu này là nguồn chuẩn cho Stitch (bước 2.3) và cho skill `futureboxes-ui` (bước 2.4). Nguồn đề xuất: `design/stitch/style-proposals.md`. Mô tả màn hình: `design/screens/`.

## Thuật ngữ

| Thuật ngữ | Giải thích ngắn | Ví dụ |
|-----------|-----------------|-------|
| Token thiết kế | Giá trị thiết kế được đặt tên và dùng lại ở mọi nơi, thay vì gõ mã màu hay số rải rác. | `color.accent = #FFC857`, `radius.card = 20` |
| Bề mặt | Màu của khối nằm trên nền (thẻ, tấm, hộp thoại). | Thẻ `#1B1F3B` trên nền `#0F1226` |
| Vầng sáng | Quầng sáng màu quanh một khối, thay cho bóng đổ ở chủ đề tối. | Thẻ `ready` có vầng vàng |
| Tỷ lệ tương phản | Con số so độ sáng chữ với nền theo WCAG 2.1 (AA: 4,5:1 cho chữ thường, 3:1 cho chữ lớn và thành phần giao diện). | Chữ chính trên nền đạt 16,63:1 |
| Số đều độ rộng (tabular) | Kiểu chữ số mà mọi chữ số rộng bằng nhau, nên số đếm ngược đổi không làm chữ nhảy. | "5:30:45" |
| Đường cong chuyển động (easing) | Quy luật nhanh/chậm của hoạt ảnh. | Giảm tốc khi vào, tăng tốc khi ra |
| Giảm chuyển động | Cài đặt trợ năng của điện thoại để hạn chế hoạt ảnh. | Bật thì pháo giấy thành biểu tượng tĩnh |

## 1. Nguyên tắc chung

1. Chủ đề tối là chủ đề duy nhất ở v1, nhưng **mọi giá trị đi qua token** để thêm chủ đề sáng sau này (mục 3).
2. Cảm giác: yên tĩnh, hồi hộp có kiểm soát. Màu nhấn vàng chỉ dùng tiết kiệm cho việc quan trọng nhất của màn hình (nút chính, hộp `ready`).
3. Chỉ tiếng Việt trên giao diện (PRD C6). Câu chữ lấy nguyên văn từ `design/screens/`.
4. Không thêm thành phần ngoài mô tả màn hình.
5. Ưu tiên hiệu năng: nền tĩnh, vầng sáng mô phỏng bằng viền và gradient, không làm mờ nền (blur) trên danh sách.

### Các điều CẤM

| # | Cấm | Lý do |
|---|-----|-------|
| 1 | Thanh tab ở đáy màn hình | Ứng dụng chỉ có Màn hình Chính + nút "Lưu trữ" |
| 2 | Nút hồ sơ/tài khoản/avatar | Không có tài khoản (PRD) |
| 3 | Màn hình Cài đặt, nút bánh răng | Không có ở v1 (GĐ13.1); "Mở Cài đặt" chỉ là nút chữ mở cài đặt hệ điều hành |
| 4 | Chữ tiếng Anh trên giao diện (ví dụ "Capsule Stream", "Settings", "Home") | Ứng dụng chỉ tiếng Việt |
| 5 | Thành phần không có trong tệp `.md` (dòng phụ tự thêm, "HỘP #01", số liệu thống kê, tìm kiếm, bộ lọc) | Giữ đúng phạm vi |
| 6 | Hiện văn bản hay ảnh của hộp `locked` ở bất kỳ đâu | AC 5.1 |
| 7 | Màu đỏ gắt, dấu x, "thất bại" ở biến thể Động viên | AC 10.2 |
| 8 | Ảnh chụp màn hình lẫn vào hình minh họa; logo/biểu tượng vỡ hình | Chất lượng |

## 2. Token thiết kế

Quy ước tên: `nhóm.vai-trò`. Giá trị dưới đây là chủ đề **tối** (`theme.dark`).

### 2.1 Màu

Tương phản đo theo công thức WCAG 2.1. Cột "Nền / Thẻ / Tấm" là tỷ lệ của màu đó trên `bg.base` / `bg.surface` / `bg.raised`.

| Token | Giá trị | Nền | Thẻ | Tấm | Dùng cho |
|-------|---------|-----|-----|-----|----------|
| `color.bg.base` | `#0F1226` | | | | Nền mọi màn hình |
| `color.bg.surface` | `#1B1F3B` | 1,15 so với nền | | | Thẻ hộp, dòng Lưu trữ, ô nhập, khối nội dung |
| `color.bg.raised` | `#262B52` | | 1,19 | | Tấm trượt đáy, hộp thoại, thông báo ngắn, nút phụ nhấn |
| `color.bg.scrim` | `rgba(5,6,16,0.72)` | | | | Lớp phủ mờ sau tấm và hộp thoại |
| `color.bg.photo` | `#000000` | | | | Nền trình xem ảnh toàn màn hình |
| `color.text.primary` | `#F4F1FF` | 16,63 | 14,45 | 12,18 | Tiêu đề, nội dung |
| `color.text.secondary` | `#B9B6D6` | 9,45 | 8,21 | 6,92 | Mô tả, nhãn, dòng phụ |
| `color.text.muted` | `#9490BD` | 6,15 | 5,35 | 4,51 | Gợi ý, bộ đếm, chữ giữ chỗ (placeholder). **Không** dùng trên thứ cao hơn `bg.raised` |
| `color.text.disabled` | `#6B6890` | 3,53 | 3,07 | 2,59 | Chỉ cho thành phần vô hiệu (không bắt buộc đạt AA theo WCAG) |
| `color.text.onAccent` | `#0F1226` | | | | Chữ trên nút vàng: 12,03 so với `accent` |
| `color.accent` | `#FFC857` | 12,03 | 10,45 | 8,81 | Nút chính, nút nổi (+), hộp `ready`, tiêu điểm |
| `color.accent.pressed` | `#E6AE3C` | 9,24 | | | Nút chính khi nhấn |
| `color.accent.soft` | `rgba(255,200,87,0.14)` | | | | Nền nhãn "Sẵn sàng mở", vầng sáng |
| `color.border.subtle` | `rgba(255,255,255,0.08)` | | | | Viền thẻ, đường kẻ |
| `color.border.strong` | `#6E73A8` | 4,12 | 3,58 | 3,02 | Viền ô nhập, nút phụ (thành phần giao diện cần 3:1) |
| `color.focus` | `#FFC857` | | | | Vòng tiêu điểm 2 pt, cách 2 pt |
| `color.error` | `#FF8A80` | 8,11 | 7,05 | 5,94 | Lỗi kiểm tra, nút nguy hiểm (luôn kèm biểu tượng + chữ) |
| `color.error.soft` | `rgba(255,138,128,0.14)` | | | | Nền biểu ngữ lỗi, nút "Xóa" khi vuốt |
| `color.success` | `#6EE7A8` | 12,04 | 10,46 | 8,81 | Dấu tích thành công, đã lưu |
| `color.warning` | `#FFB86B` | 10,86 | 9,44 | 7,95 | Bộ đếm gần giới hạn (từ 1900/2000), nhắc nhở "Sau khi khóa..." |
| `color.warning.soft` | `rgba(255,184,107,0.14)` | | | | Nền khối nhắc nhở |

**Màu 4 loại hộp** (mỗi loại một màu **và** một biểu tượng; luôn kèm tên loại bằng chữ). Cả bốn đủ làm chữ lẫn biểu tượng trên nền, thẻ và tấm.

| Loại | Token | Giá trị | Nền | Thẻ | Tấm | Biểu tượng (nét tròn, đặt trong vòng tròn mờ) |
|------|-------|---------|-----|-----|-----|----------------|
| Cảm xúc | `color.type.emotion` | `#FF8FA3` | 8,56 | 7,44 | 6,27 | Trái tim |
| Mục tiêu | `color.type.goal` | `#5EEAD4` | 12,51 | 10,87 | 9,16 | Lá cờ |
| Kỷ niệm | `color.type.memory` | `#C4B5FD` | 10,02 | 8,71 | 7,34 | Máy ảnh |
| Quyết định | `color.type.decision` | `#7DD3FC` | 11,10 | 9,65 | 8,13 | La bàn |

Mỗi loại có thêm `color.type.<loại>.soft` = cùng màu ở độ mờ 16% (nền vòng tròn biểu tượng, nền nhãn câu trả lời) và `color.type.<loại>.glow` = cùng màu ở 30% (vầng sáng ở màn hình mở hộp/khóa hộp).

**Biến thể hiệu ứng ăn mừng** (chỉ dùng ở `celebration`): Chúc mừng dùng vàng `#FFC857` + 4 màu loại + trắng; Trung tính dùng `#B9B6D6` + `#7DD3FC`; Động viên dùng cam ấm `#FFB86B` + hồng đào `#FF8FA3` (không đỏ); Hoài niệm dùng vàng ấm `#FFD98A` + `#FFB86B`.

### 2.2 Phông chữ

Phông: **Be Vietnam Pro** (đầy đủ dấu tiếng Việt). Chỉ nạp 3 độ đậm: 400, 600, 700 (đề xuất thêm 800 cho số đếm ngược lớn nếu cần; mỗi độ đậm là một tệp). Tra gói `@expo-google-fonts/be-vietnam-pro` qua Context7 khi làm thật.

Chiều cao dòng đặt cao hơn thường lệ (1,4–1,5) để dấu xếp chồng ("ệ", "ữ") không bị cắt.

| Token | Cỡ / chiều cao dòng | Độ đậm | Khoảng chữ | Dùng cho |
|-------|---------------------|--------|-----------|----------|
| `type.display` | 32 / 44 | 700 | -0,2 | Lời nhắn lớn ở hiệu ứng, tiêu đề giới thiệu |
| `type.title` | 24 / 34 | 700 | 0 | Tiêu đề màn hình, câu hỏi ở Tự đánh giá |
| `type.heading` | 20 / 28 | 600 | 0 | Tiêu đề tấm, hộp thoại, tên loại ở tiêu đề chi tiết |
| `type.body` | 16 / 24 | 400 | 0 | Nội dung, mô tả (nội dung hộp dùng cỡ này, `body.lg` 17/26 ở màn Mở hộp/Chi tiết cho dễ đọc) |
| `type.body.strong` | 16 / 24 | 600 | 0 | Nhấn mạnh trong nội dung, nhãn nút phụ |
| `type.label` | 14 / 20 | 600 | 0,1 | Nhãn trường, nhãn nút, tên loại trên thẻ |
| `type.caption` | 12 / 16 | 400 | 0,2 | Bộ đếm "0/2000", gợi ý, dòng phụ nhỏ |
| `type.countdown.lg` | 40 / 48 | 700, số đều độ rộng | 0 | Đếm ngược ở tấm hộp đang khóa |
| `type.countdown.sm` | 14 / 20 | 600, số đều độ rộng | 0 | Đếm ngược trên thẻ hộp (tối đa 2 dòng) |

- Số đều độ rộng: trong React Native dùng `fontVariant: ['tabular-nums']`. Kiểm tra Be Vietnam Pro có hỗ trợ; nếu không, dùng độ rộng tối thiểu cho cụm số để không nhảy.
- Mỗi màn hình tối đa 3–4 cỡ chữ.
- Cỡ chữ động: không khóa; thẻ hộp, nút giới hạn 130% (`maxFontSizeMultiplier = 1.3`); phần khác theo hệ thống.
- Chữ trên nền tối: đừng dùng độ đậm 300 trở xuống (nét mảnh bị nhòe).

### 2.3 Khoảng cách (thang 4/8)

| Token | Giá trị (pt) | Dùng cho |
|-------|-------------|----------|
| `space.1` | 4 | Khoảng cách giữa biểu tượng và chữ nhỏ |
| `space.2` | 8 | Khoảng cách tối thiểu giữa hai vùng chạm; trong nhóm chặt |
| `space.3` | 12 | Khoảng cách giữa 2 cột lưới thẻ; giữa các khối nhỏ |
| `space.4` | 16 | Đệm trong thẻ; khoảng cách giữa các trường |
| `space.5` | 20 | **Lề ngoài mọi màn hình** (trái/phải) |
| `space.6` | 24 | Khoảng cách giữa các nhóm |
| `space.8` | 32 | Khoảng cách giữa các phần lớn |
| `space.12` | 48 | Khoảng cách quanh hình minh họa lớn |

Khung tham chiếu 390 x 844 pt (kiểm tra thêm 360 x 800 và 320 x 568). Ở 360 pt, thẻ hộp rộng khoảng (360 - 2x20 - 12) / 2 = 154 pt.

### 2.4 Bo góc

| Token | Giá trị | Dùng cho |
|-------|---------|----------|
| `radius.sm` | 8 | Chip nhỏ, nhãn câu trả lời, ảnh thu nhỏ |
| `radius.md` | 12 | Nút, ô nhập, thông báo ngắn |
| `radius.card` | 20 | Thẻ hộp, dòng Lưu trữ, hộp thoại, khối nội dung |
| `radius.sheet` | 28 (chỉ hai góc trên) | Tấm trượt đáy |
| `radius.full` | 999 | Nút nổi, vòng tròn biểu tượng, chấm chỉ báo, chip lựa chọn nhanh |

### 2.5 Độ nổi: viền, vầng sáng, bóng

Ở chủ đề tối, độ nổi thể hiện bằng **bề mặt sáng hơn + viền + vầng sáng**, gần như không dùng bóng đen.

| Token | Mô tả | Cách làm thật (tương thích hai nền tảng) |
|-------|-------|------------------------------------------|
| `elevation.0` | Phẳng (nền) | Không viền |
| `elevation.1` | Thẻ thường | `bg.surface` + viền 1 pt `border.subtle` |
| `elevation.2` | Tấm, hộp thoại | `bg.raised` + viền 1 pt `border.subtle`; không bóng |
| `glow.ready` | Thẻ hộp `ready` | Viền 1,5 pt `accent` ở 70% + nền thẻ gradient dọc (đỉnh `rgba(255,200,87,0.28)` về `bg.surface`). iOS: thêm bóng `shadowColor #FFC857, opacity 0.25, radius 16, offset 0`. **Android không có bóng màu**: chỉ dựa vào viền + gradient; không dùng `elevation` để giả vầng sáng | (cập nhật 2026-11-30 theo duyệt F2: đỉnh gradient từ 0,12 lên 0,28 cho rõ hơn)
| `glow.fab` | Nút nổi (+) | Như `glow.ready`, cường độ 0,35; Android thêm vòng tròn gradient tĩnh nằm sau nút |
| `glow.type` | Hình hộp ở màn Mở/Khóa | Vòng tròn gradient xuyên tâm màu `type.<loại>.glow` nằm sau hình hộp |

### 2.6 Độ mờ

| Token | Giá trị | Dùng cho |
|-------|---------|----------|
| `opacity.disabled` | 0,4 | Nút vô hiệu |
| `opacity.pressed` | 0,85 | Phản hồi nhấn nhẹ cho thành phần không đổi màu |
| `opacity.scrim` | 0,72 (đã gồm trong `bg.scrim`) | Lớp phủ |
| `opacity.hint` | 0,6 | Gợi ý "Chạm để bỏ qua" sau khi mờ dần |
| `opacity.skeleton` | 0,5 ↔ 0,9 | Khung chờ nhấp nháy nhẹ |

### 2.7 Chuyển động

Chỉ làm động `transform` và `opacity` (Reanimated, chạy trên luồng giao diện).

| Token | Thời lượng | Dùng cho |
|-------|-----------|----------|
| `motion.press` | 100 ms | Thu nhỏ còn 97% khi nhấn |
| `motion.fast` | 150 ms | Đổi trạng thái nhỏ, mờ chéo nút "Tiếp" → "Bắt đầu" |
| `motion.base` | 200 ms | Hộp thoại, chấm chỉ báo |
| `motion.slow` | 300 ms | Tấm trượt, chuyển trang, thẻ đổi vị trí |
| `motion.reveal` | 1000–2000 ms | Hoạt ảnh khóa/mở hộp |
| `motion.celebrate` | 2000–3000 ms | Hiệu ứng chúc mừng, có thể bỏ qua |
| `motion.breathe` | chu kỳ 3000 ms | Nhịp "thở" của thẻ `ready` (chỉ độ sáng viền), tối đa 3 thẻ |

| Đường cong | Giá trị | Dùng khi |
|-----------|---------|----------|
| `ease.enter` | cubic-bezier(0, 0, 0.2, 1) (giảm tốc) | Thành phần xuất hiện |
| `ease.exit` | cubic-bezier(0.4, 0, 1, 1) (tăng tốc) | Thành phần biến mất |
| `ease.standard` | cubic-bezier(0.4, 0, 0.2, 1) | Di chuyển trong màn hình |
| `spring.soft` | lò xo nhẹ (độ cứng 180, giảm chấn 18) | Nhấn mạnh: thẻ mới vào, dấu tích, nảy ở trang cuối |

Giảm chuyển động: bỏ nảy, thị sai, nhịp "thở", pháo giấy; chỉ giữ mờ chéo 150 ms; dấu hiệu `ready` là viền cố định.

## 3. Cấu trúc token để thêm chủ đề sáng sau này

Quyết định đã chốt: một chủ đề trước, cấu trúc cho phép thêm sau.

- Token chia hai tầng: **tầng gốc** (giá trị thô, ví dụ `palette.indigo.900 = #0F1226`) và **tầng ngữ nghĩa** (vai trò, ví dụ `color.bg.base`). Code giao diện **chỉ dùng tầng ngữ nghĩa**; không gõ mã màu trực tiếp.
- Mọi tên ở mục 2.1 là tên ngữ nghĩa. Chủ đề sáng sau này chỉ cần cung cấp thêm một bảng giá trị cho cùng danh sách tên (`theme.light`), kèm kiểm tra lại tương phản (đặc biệt 4 màu loại hộp phải đậm hơn).
- Token không đổi theo chủ đề: khoảng cách, bo góc, kiểu chữ (cỡ, đậm), thời lượng và đường cong.
- Token riêng của chủ đề: màu, vầng sáng (ở chủ đề sáng thay bằng bóng mềm), `bg.scrim`.
- Đề xuất cài đặt: một đối tượng `themes = { dark: {...} }` và hook `useTheme()`; ở v1 chỉ trả về `dark`.

## 4. Quy tắc thành phần dùng chung

Mọi thành phần: vùng chạm tối thiểu 44 x 44 pt (nút chính cao 48–52 pt), khoảng cách giữa hai vùng chạm kề nhau tối thiểu 8 pt, có nhãn trợ năng và trạng thái (mặc định, nhấn, vô hiệu, đang tải, tiêu điểm).

### 4.1 Thẻ hộp (Màn hình Chính)

Khối vuông bo `radius.card`, đệm `space.4`, tối thiểu cao 128 pt (đủ 2 dòng đếm ngược). Nội dung từ trên xuống: vòng tròn biểu tượng loại 40 pt (`type.<loại>.soft`, biểu tượng màu loại) → tên loại (`type.label`, `text.secondary`) → dòng trạng thái.

| Trạng thái | Giao diện |
|-----------|-----------|
| `locked` | `elevation.1`; dòng trạng thái là đếm ngược `type.countdown.sm` màu `text.primary`; biểu tượng ổ khóa nhỏ 14 pt cạnh đếm ngược. Không có văn bản hay ảnh của hộp |
| `ready` | `glow.ready`; dòng trạng thái là nhãn "Sẵn sàng mở" trên nền `accent.soft`, chữ `accent`, kèm biểu tượng tia sáng (dấu hiệu hình ảnh ngoài màu); nhịp "thở" tối đa 3 thẻ đầu |
| nhấn | Thu nhỏ 97% trong 100 ms |
| khung chờ | Ô `bg.surface` cùng kích thước, `opacity.skeleton` |

### 4.2 Dòng hộp (Lưu trữ)

Thẻ ngang `elevation.1`, `radius.card`, đệm 16. Hàng 1: biểu tượng loại 32 pt + "Hộp [Loại]" (`type.label`) + nhãn câu trả lời bên phải ("Có", "Không", "4/5") trong chip `radius.sm`, nền `type.<loại>.soft`, chữ màu loại. Hàng 2–3: "Tạo ngày ...", "Mở ngày ..." (`type.caption`, `text.muted`). Hàng 4: 2 dòng xem nhanh (`type.body`, `text.secondary`, tối đa 2 dòng). Vuốt sang trái lộ nút "Xóa" (`error.soft`, chữ `error`, kèm biểu tượng thùng rác).

### 4.3 Nút

| Loại | Giao diện | Dùng cho |
|------|-----------|----------|
| Chính | Cao 52, `radius.md`, nền `accent`, chữ `text.onAccent` `type.label` 16/600; nhấn: `accent.pressed` + thu nhỏ 97%; vô hiệu: `opacity.disabled`; đang tải: vòng quay thay chữ, giữ nguyên kích thước | "Tiếp tục", "Xem trước", "Khóa hộp", "Hoàn tất", "Bắt đầu", "Tạo hộp", "Mở hộp", "Thử lại" |
| Phụ | Cao 52 (hoặc 44 khi đứng cạnh nút chính trong hộp thoại), nền trong suốt, viền 1,5 pt `border.strong`, chữ `text.primary` | "Sửa", "Hủy", "Ở lại", "Đóng" |
| Chữ | Không nền, chữ `accent` `type.label`, vùng chạm 44 | "Đổi", "Bỏ qua", "Mở Cài đặt" |
| Nguy hiểm | Nền `error.soft`, viền 1,5 pt `error`, chữ `error`, kèm biểu tượng thùng rác (không chỉ bằng màu); không đỏ đặc gắt | "Xóa", "Xóa hộp", "Bỏ" |
| Nút nổi (+) | 56 x 56, `radius.full`, nền `accent`, dấu cộng `text.onAccent` 28 pt, `glow.fab`; góc dưới phải cách mép 20 và nằm trong vùng an toàn | Chỉ ở Màn hình Chính khi có hộp |

Hai nút đáy: nút chính chiếm phần lớn bề rộng, nút phụ bên trái. Trong hộp thoại: phụ trái, chính/nguy hiểm phải; xếp dọc khi chữ lớn.

### 4.4 Ô nhập có bộ đếm

Nhãn `type.label` phía trên (đánh dấu bắt buộc bằng dấu * màu `accent`). Ô: nền `bg.surface`, viền 1,5 pt `border.strong`, `radius.md`, đệm 16, chữ `type.body`, giữ chỗ `text.muted`. Bộ đếm "X/N" canh phải dưới ô (`type.caption`).

| Trạng thái | Giao diện |
|-----------|-----------|
| Thường | Như trên |
| Tiêu điểm | Viền 2 pt `focus` |
| Cảnh báo (từ 1900/2000) | Bộ đếm `warning` |
| Lỗi | Viền 1,5 pt `error`, dòng lỗi dưới ô: biểu tượng cảnh báo + chữ `error` (`type.caption`) |

### 4.5 Thẻ chọn (nhóm lựa chọn đơn)

Thẻ `elevation.1`, `radius.card`. Đã chọn: viền 2 pt màu loại (hoặc `accent` khi không có loại), nền chuyển sang `bg.raised`, dấu tích đầy ở góc (khác vòng rỗng, không chỉ dựa vào màu). Cùng quy tắc cho nút "Có"/"Không", sao và chip "1 tuần/1 tháng/1 năm" (chip `radius.full`, cao 48).

### 4.6 Hộp thoại xác nhận

Giữa màn hình, rộng tối đa 320 pt, `bg.raised`, `radius.card`, đệm 24, viền `border.subtle`, nền sau `bg.scrim`. Tiêu đề `type.heading`, nội dung `type.body` `text.secondary`, hai nút cạnh nhau cách 12. Biểu tượng nhỏ phía trên tiêu đề là tùy chọn (ổ khóa cho "Khóa hộp này?", thùng rác cho "Xóa hộp này?").

### 4.7 Tấm trượt đáy

`bg.raised`, `radius.sheet` hai góc trên, viền trên `border.subtle`, tay nắm 40 x 4 pt `border.strong` cách đỉnh 8, đệm 24, `bg.scrim` phía sau. Đóng bằng nút, chạm ngoài, kéo xuống, phím quay lại.

### 4.8 Thông báo ngắn

Nổi ở đáy (trên vùng an toàn, cách đáy 24), `bg.raised`, `radius.md`, viền `border.subtle`, biểu tượng + 1–2 dòng `type.body`; tự biến mất sau 4 giây; có thể kèm nút chữ ("Thử lại"). Vào bằng `ease.enter` 200 ms trượt lên 12 pt + mờ dần.

### 4.9 Biểu ngữ

Dải `radius.md`, đệm 12, biểu tượng + chữ + nút chữ + nút đóng (x) 44 pt. Thông tin (bật thông báo): nền `accent.soft`, viền `accent` 40%. Lỗi: nền `error.soft`, viền `error` 40%, biểu tượng cảnh báo.

### 4.10 Trạng thái trống, đang tải, lỗi

| Trạng thái | Quy tắc |
|-----------|---------|
| Trống | Hình hộp minh họa 160–200 pt (hộp đóng, ánh sao mờ), dòng chính `type.title` căn giữa, dòng phụ `type.body` `text.secondary`, một nút chính. Màn Chính và Lưu trữ cùng họ hình nhưng khác nội dung |
| Đang tải | Khung chờ cùng kích thước thành phần thật; không dùng vòng quay toàn màn hình, trừ nút/chỉ báo tải thêm |
| Lỗi | Biểu tượng (hộp nứt hoặc cảnh báo) + câu lỗi `type.heading` + (dòng giải thích) + nút "Thử lại"; giọng trấn an |

### 4.11 Thanh tiêu đề

Cao 56 + vùng an toàn trên. Màn hình gốc (Chính): tên "FutureBoxes" `type.title` bên trái, nút "Lưu trữ" bên phải (biểu tượng + chữ, vùng chạm 44). Màn hình khác: nút quay lại (mũi tên "<", 44 pt) bên trái, tiêu đề `type.heading` căn giữa hoặc trái nhất quán; **không** có nút nào khác ở bên phải trừ khi tệp mô tả. Nền trong suốt trên nền chính, không đường kẻ.

### 4.12 Chấm chỉ báo trang, ảnh thu nhỏ

Chấm 8 pt `border.strong`; chấm hiện tại giãn thành 24 x 8 `accent` (khác kích thước, không chỉ màu). Ảnh thu nhỏ vuông 88–104 pt `radius.sm`, dấu x ở góc là vòng tròn 24 pt mờ nhưng vùng chạm 44; lỗi: ô `bg.surface` + biểu tượng ảnh vỡ + "Không tải được ảnh".

## 5. Biểu tượng và hình hộp

- Bộ biểu tượng nét tròn (đầu và góc bo tròn), nét 1,75–2 pt, cỡ 20/24/32 pt. Đề xuất `@expo/vector-icons` (Feather/Ionicons/MaterialCommunityIcons) hoặc SVG riêng cho 4 biểu tượng loại. Bắt buộc đồng nhất một họ nét.
- Biểu tượng loại luôn nằm trong vòng tròn `type.<loại>.soft`, màu nét là màu loại.
- Biểu tượng trang trí: ẩn khỏi trình đọc màn hình. Biểu tượng mang nghĩa: có nhãn trợ năng.
- **Hình hộp thời gian** (dùng ở giới thiệu, khóa, mở, ăn mừng, trạng thái trống): khối hộp đơn giản nét sáng, thân màu `bg.raised` viền sáng nhẹ, ổ khóa vàng `accent`. Phải xuất thành **lớp riêng** để làm hoạt ảnh: (1) tia sáng/ánh sáng nền, (2) thân hộp, (3) nắp hộp (xoay quanh bản lề phía sau), (4) ổ khóa/khóa cài, (5) đốm sao/hạt. Mang màu loại ở viền và vầng sáng. Hình minh họa tuyệt đối không chứa ảnh chụp màn hình giao diện hay chữ.
- Nền sao: ảnh tĩnh nhẹ (chấm nhỏ độ mờ thấp) hoặc gradient dọc `#0F1226` → `#14183A`; không chuyển động hàng trăm hạt.
- Logo: đơn giản (hộp + ngôi sao nhỏ, màu `accent`), hiển thị đúng trên nền `bg.base`; không có dòng chữ khác ngoài "FutureBoxes".

## 6. Hoạt ảnh

- Chỉ `transform` và `opacity`; không làm động kích thước/bố cục danh sách dài, không bóng nặng, không blur.
- Mục tiêu 60 FPS; một đồng hồ chung cho đếm ngược, số đổi không có hoạt ảnh.
- Phản hồi nhấn: thu 97% / 100 ms. Haptic chỉ ở điểm có nghĩa (chọn nhẹ, xác nhận vừa, khóa chắc, kết quả thành công).
- Mỗi hoạt ảnh lớn (khóa, mở, ăn mừng, trượt trang) có phương án giảm chuyển động (mục 2.7).
- Không nhấp nháy quá 3 lần mỗi giây.
- Chi tiết từng màn: xem mục "Hoạt ảnh & phản hồi" trong tệp màn hình.

## 7. Khả năng tiếp cận (tối thiểu WCAG 2.1 AA)

- Tương phản: chữ thường ≥ 4,5:1, chữ lớn và thành phần giao diện ≥ 3:1 (mọi token ở mục 2.1 đã kiểm). Không dùng `text.disabled` cho thông tin cần đọc.
- Vùng chạm ≥ 44 x 44 pt (nút chính 48 trở lên); khoảng cách giữa hai vùng chạm ≥ 8 pt.
- Màu không phải kênh thông tin duy nhất: loại hộp có biểu tượng + tên; `ready` có nhãn + tia sáng + viền; lỗi có biểu tượng + chữ; lựa chọn có dấu tích.
- Cỡ chữ động: không khóa; thẻ hộp và nút giới hạn 130%; màn hình cuộn được khi chữ lớn; nút đáy cố định.
- Mọi thành phần tương tác có nhãn, vai trò, trạng thái; thứ tự đọc tự nhiên; cử chỉ có cách thay thế (vuốt xóa có nút "Xóa" ở Chi tiết; vuốt trang có nút "Tiếp").
- Hộp `locked`: nhãn trợ năng không chứa văn bản hộp.

## 8. Quy tắc viết cho Stitch (bắt buộc ở mọi lần sinh)

1. Chỉ định thiết bị **MOBILE**, khung 390 x 844; kiểm tra ảnh xuất rộng 780 (hoặc tỷ lệ tương đương), nếu ra khung rộng thì sinh lại.
2. Dùng hệ thiết kế của dự án (tạo từ tệp này) cho mọi màn hình.
3. Câu chữ tiếng Việt đúng nguyên văn tệp màn hình; nêu rõ "không có thanh tab đáy, không nút hồ sơ, không nút cài đặt, không chữ tiếng Anh".
4. Sau khi sinh: xem ảnh, đối chiếu mục "Các điều CẤM" và màu token; sửa hoặc sinh lại.
