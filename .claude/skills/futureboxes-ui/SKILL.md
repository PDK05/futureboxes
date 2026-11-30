---
name: futureboxes-ui
description: Nguồn chuẩn cho mọi việc dựng hoặc sửa giao diện (UI) và hoạt ảnh của ứng dụng FutureBoxes (React Native + Expo, chủ đề tối "Đêm sao thư thả"). Dùng khi viết hoặc chỉnh màn hình, thành phần, token (màu, chữ, khoảng cách), hoạt ảnh Reanimated, câu chữ giao diện, trợ năng; khi cần lấy mockup từ Google Stitch; hoặc khi đối chiếu code giao diện với thiết kế.
---

# FutureBoxes UI

Skill này gom toàn bộ quy ước giao diện của dự án. Dùng nó **trước khi** viết bất kỳ mã giao diện nào. Phong cách đã duyệt: **"Đêm sao thư thả"**, chủ đề tối, yên tĩnh, màu nhấn vàng `#FFC857` dùng tiết kiệm. Chỉ tiếng Việt.

Thuật ngữ: *token thiết kế* là giá trị đặt tên dùng lại ở mọi nơi (ví dụ `color.accent`) thay cho mã màu gõ rải rác; *vầng sáng* là quầng sáng màu thay cho bóng đổ ở chủ đề tối; *tabular-nums* là kiểu chữ số đều độ rộng để số đếm ngược không nhảy.

## Nguyên tắc cốt lõi

1. **Mọi giá trị đi qua token.** Code giao diện chỉ dùng tên ngữ nghĩa (`color.bg.surface`, `space.4`, `radius.card`), không gõ `#1B1F3B` hay số rời. Tạo một chủ đề (`themes.dark`) và hook `useTheme()` để thêm chủ đề sáng sau này.
2. **Chỉ làm động `transform` và `opacity`** bằng Reanimated; mọi hoạt ảnh lớn có phương án giảm chuyển động.
3. **Màu không là kênh duy nhất**: loại hộp có biểu tượng + tên; `ready` có nhãn + tia sáng + viền; lỗi có biểu tượng + chữ; lựa chọn có dấu tích.
4. **Vùng chạm >= 44 x 44 pt**, khoảng cách giữa hai vùng chạm >= 8 pt, mọi thành phần tương tác có nhãn trợ năng và trạng thái.
5. **Cỡ chữ động**: không khóa; thẻ hộp và nút giới hạn `maxFontSizeMultiplier = 1.3`.
6. **Hộp `locked` không bao giờ lộ văn bản hay ảnh** (kể cả nhãn trợ năng, thông báo).
7. **Không thêm thành phần ngoài mô tả** trong `design/screens/<ten>.md`.

## Quy trình dựng một màn hình

1. Đọc `design/screens/<ten>.md` (mục đích, thành phần, trạng thái trống/đang tải/lỗi, hoạt ảnh, trợ năng).
2. Xem ảnh `design/stitch/screens/<ten>.png` (bảng ánh xạ và **lệch đã biết cần bỏ qua**: `references/screens-map.md`). Cần chi tiết hơn thì lấy từ Stitch: `references/stitch.md`.
3. Áp token (`references/tokens.md`) và thành phần dùng chung (`references/components.md`); tái dùng thành phần có sẵn trước khi tạo mới.
4. Câu chữ lấy nguyên văn từ `references/copy.md`, không tự viết.
5. Hoạt ảnh theo `references/motion.md`; viết cả nhánh giảm chuyển động.
6. Tra Context7 / docs Expo SDK 58 cho API thư viện trước khi dùng (không dựa vào trí nhớ).
7. Kiểm tra: danh sách "Điều cấm" bên dưới, trợ năng (nhãn, vùng chạm, tương phản, chữ 130%), màn hình 390x844, 360x800, 320x568; chạy `npx tsc --noEmit` và `npx expo lint`.
8. Áp dụng thêm `vercel-react-native-skills` (hiệu năng danh sách, `Pressable`, ảnh `expo-image`, vùng an toàn). Dự án bật React Compiler: dùng `.get()` / `.set()` cho shared value.

## Điều cấm

| # | Cấm |
|---|-----|
| 1 | Thanh tab ở đáy màn hình |
| 2 | Nút hồ sơ, tài khoản, avatar |
| 3 | Màn hình Cài đặt, biểu tượng bánh răng (nút chữ "Mở Cài đặt" chỉ mở cài đặt hệ điều hành) |
| 4 | Chữ tiếng Anh trên giao diện ("Home", "Settings", "Capsule Stream"...) |
| 5 | Thành phần ngoài tệp mô tả: dòng phụ tự thêm, "HỘP #01", thống kê, tìm kiếm, bộ lọc |
| 6 | Bóng màu bằng `elevation` trên Android để giả vầng sáng (chỉ dùng viền + gradient); không bóng đen nặng |
| 7 | Làm mờ nền (`expo-blur`) trên danh sách; làm động `width`, `height`, `top`, `left`, `margin` |
| 8 | Màu đỏ gắt, dấu x, chữ "thất bại" ở biến thể Động viên (AC 10.2) |
| 9 | Chữ độ đậm <= 300 trên nền tối; mã màu gõ trực tiếp trong thành phần |
| 10 | Nhấp nháy quá 3 lần mỗi giây; hoạt ảnh không có nhánh giảm chuyển động |
| 11 | `TouchableOpacity`/`TouchableHighlight` (dùng `Pressable`) |

## Thứ tự ưu tiên khi các nguồn mâu thuẫn

**PRD (`PRD.md`) > `design/screens/*.md` > `design/design-rules.md` > ảnh Stitch.** Ảnh Stitch chỉ để tham khảo bố cục và không khí; nhiều ảnh còn lệch nhỏ (xem `references/screens-map.md`). Số liệu token thực tế của hệ thiết kế Stitch cũng lệch nhẹ `design-rules.md`: theo `design-rules.md` (ghi chú lệch ở `references/tokens.md` mục 12). Mâu thuẫn chưa giải được: hỏi người dùng, không tự quyết.

## Tệp tham chiếu

| Tệp | Nội dung |
|-----|----------|
| [references/tokens.md](references/tokens.md) | Token đầy đủ (màu, 4 màu loại hộp, chữ, khoảng cách, bo góc, độ nổi, độ mờ, chuyển động) + mẫu TypeScript `src/theme/` + nạp phông |
| [references/components.md](references/components.md) | Đặc tả thành phần dùng chung: giao diện, trạng thái, kích thước, trợ năng, tên và props đề xuất |
| [references/motion.md](references/motion.md) | Hoạt ảnh Reanimated, giảm chuyển động, rung `expo-haptics` |
| [references/screens-map.md](references/screens-map.md) | 19 màn hình: tệp `.md`, ảnh Stitch, ID, route đề xuất, lệch cần bỏ qua |
| [references/stitch.md](references/stitch.md) | Lấy mockup từ Stitch MCP, sinh màn mới, xử lý hết thời gian |
| [references/copy.md](references/copy.md) | Toàn bộ câu chữ giao diện đã duyệt, theo màn hình, và quy tắc văn phong |

Nguồn gốc: `design/design-rules.md` (quy tắc), `design/screens/` (mô tả), `design/stitch/README.md` (ID, câu chữ mới đã duyệt 2026-11-30).
