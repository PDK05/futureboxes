# Đề xuất phong cách giao diện (bước 2.3, phần đầu)

Ngày: 2026-11-29. Người dùng chưa có slides quy tắc thiết kế nên tài liệu này tự đề xuất 3 phong cách để chọn. **Chưa tạo thiết kế cho toàn bộ màn hình** và **chưa viết `design/design-rules.md`** (sẽ viết sau khi chọn).

## Thuật ngữ dùng trong tài liệu

| Thuật ngữ | Giải thích ngắn | Ví dụ |
|-----------|-----------------|-------|
| Tỷ lệ tương phản | Con số so độ sáng của chữ với nền; WCAG AA (chuẩn trợ năng) yêu cầu từ 4,5:1 cho chữ thường, 3:1 cho chữ lớn và biểu tượng. Càng cao càng dễ đọc. | Chữ `#3B2A20` trên nền `#FBF5EA` đạt 12,58:1. |
| Token thiết kế | Giá trị thiết kế đặt tên và dùng lại ở mọi nơi, thay vì gõ mã màu rải rác. | `color.accent = #FFC857`, `radius.card = 20`. |
| Bề mặt | Màu của thẻ/khối nằm trên nền. | Thẻ hộp `#1B1F3B` nằm trên nền `#0F1226`. |
| Màu nhấn | Màu dùng tiết kiệm để dẫn mắt tới việc quan trọng. | Nút (+), nhãn "Sẵn sàng mở". |

## Phông chữ: kiểm tra hỗ trợ tiếng Việt

| Phông | Hỗ trợ dấu tiếng Việt | Có trên Google Fonts | Dùng với `expo-font` |
|-------|------------------------|----------------------|----------------------|
| Be Vietnam Pro | Đầy đủ (thiết kế riêng cho tiếng Việt) | Có | Có (gói `@expo-google-fonts/be-vietnam-pro`) |
| Nunito / Nunito Sans | Đầy đủ (tập con `vietnamese`) | Có | Có (`@expo-google-fonts/nunito`, `nunito-sans`) |
| Lora (có chân) | Đầy đủ (tập con `vietnamese`) | Có | Có (`@expo-google-fonts/lora`) |

Lưu ý khi làm thật: mỗi độ đậm là một tệp phông riêng, nên chỉ nạp 2–3 độ đậm (400, 600, 700) để giữ ứng dụng nhẹ. Cần thử bản dựng thật để xác nhận dấu xếp chồng (ví dụ "ệ", "ữ") không bị cắt dòng, nhất là ở phông có chân. Bước thực thi nên tra Context7 để lấy đúng tên gói theo Expo SDK 58.

## Tổng quan 3 phương án

| | Phong cách 1: Đêm sao thư thả | Phong cách 2: Giấy thư hoài niệm | Phong cách 3: Kẹo màu hiện đại |
|---|---|---|---|
| Chủ đề | Tối | Sáng ấm | Sáng tươi |
| Cảm giác | Yên tĩnh, hồi hộp, huyền ảo | Hoài niệm, riêng tư, thủ công | Vui, háo hức mở quà |
| Phông | Be Vietnam Pro | Lora + Be Vietnam Pro | Nunito |
| Bo góc thẻ | 20 | 14 | 28 |
| Hợp nhất với | Cảm xúc, hồi hộp chờ, dùng buổi tối | Kỷ niệm, thư gửi tương lai | Mục tiêu, trò chơi hóa |
| Rủi ro RN | Trung bình (phát sáng, nền sao) | Thấp | Cao (hộp quà 3D, nhiều hình) |

---

## Phong cách 1: Đêm sao thư thả (chủ đề tối)

**Mô tả.** Màn hình như bầu trời đêm yên tĩnh, mỗi hộp là một "vì sao" đang chờ tới giờ. Hộp sẵn sàng mở phát sáng vàng ấm, tạo cảm giác hồi hộp có kiểm soát. Hợp FutureBoxes vì việc viết cho tương lai thường diễn ra lúc tối, một mình, và màu tối làm hoạt ảnh ánh sáng nổi bật.

**Bảng màu và tỷ lệ tương phản** (đã tính bằng công thức WCAG):

| Vai trò | Mã | Tương phản | Ghi chú |
|---------|----|-----------|---------|
| Nền | `#0F1226` | | |
| Bề mặt (thẻ) | `#1B1F3B` | | |
| Chữ chính | `#F4F1FF` | 16,63:1 trên nền; 14,45:1 trên bề mặt | Đạt AA, AAA |
| Chữ phụ | `#B9B6D6` | 9,45:1 trên nền; 8,21:1 trên bề mặt | Đạt AA, AAA |
| Màu nhấn (vàng) | `#FFC857` | 12,03:1 trên nền | Chữ trên nút vàng dùng `#0F1226`, cũng 12,03:1 |
| Lỗi | `#FF8A80` | 8,11:1 trên nền | Luôn kèm biểu tượng và chữ |
| Thành công | `#6EE7A8` | 12,04:1 trên nền | |
| Cảm xúc | `#FF8FA3` | 7,44:1 trên bề mặt | Trái tim |
| Mục tiêu | `#5EEAD4` | 10,87:1 trên bề mặt | Cờ |
| Kỷ niệm | `#C4B5FD` | 8,71:1 trên bề mặt | Máy ảnh |
| Quyết định | `#7DD3FC` | 9,65:1 trên bề mặt | La bàn |

Cả 4 màu loại hộp dùng được làm chữ lẫn biểu tượng trên thẻ.

**Phông.** Tiêu đề Be Vietnam Pro 700–800; nội dung Be Vietnam Pro 400/600; số đếm ngược dùng chữ số cùng độ rộng (tabular) để số không nhảy khi đổi.

**Hình khối.** Bo góc thẻ 20, nút tròn đầy hoặc 12. Viền mảnh `rgba(255,255,255,0.08)`. Đổ bóng gần như không dùng; "độ nổi" thể hiện bằng viền sáng và vầng sáng màu (hộp `ready`: vầng vàng `0 0 16 -4 rgba(255,200,87,0.25)`). Khoảng cách theo lưới 4/8; lề ngoài 20, khoảng cách cột 12–16.

**Biểu tượng và hình hộp.** Biểu tượng nét tròn, đặt trong vòng tròn mờ cùng màu loại. Hình hộp là khối đơn giản nét sáng, ổ khóa vàng; tia sáng và đốm sao làm điểm nhấn.

**Hoạt ảnh.** Nắp hộp mở kèm ánh sáng lan ra, đốm sáng nổi lên chậm; ăn mừng bằng pháo giấy và sao lấp lánh trên nền tối (rất tương phản, đẹp). Nhịp "thở" của hộp `ready` là thay đổi độ sáng viền, hợp với yêu cầu chỉ làm động `opacity` và `transform`.

**Ưu điểm.** Cảm xúc mạnh, tương phản cao, màu loại hộp nổi rõ, hoạt ảnh ánh sáng đẹp, ít tốn pin trên màn hình OLED.
**Nhược điểm.** Người dùng ban ngày ngoài trời có thể thấy tối; chủ đề sáng sẽ phải làm thêm sau.
**Rủi ro React Native.** Vầng sáng (`shadow`/`boxShadow`) khác nhau giữa iOS và Android (Android dựa vào `elevation`, không có bóng màu); nên mô phỏng bằng viền và `LinearGradient`. Nền sao nên là ảnh nền tĩnh nhỏ, không phải hàng trăm hạt chuyển động. Không dùng làm mờ nền (blur) trên danh sách.

### Ảnh xem trước
- Màn hình Chính: `design/stitch/style-proposals/style-1-home.png`
- Hiệu ứng chúc mừng: `design/stitch/style-proposals/style-1-celebration.png`
- Stitch: screen Chính `3ff73338cc764df493c3125647676a25`; screen Chúc mừng `f469911ddcdd4c2cb8a6b4d9311646f1`; hệ thiết kế `assets/9aaf0fc5899c49e2b48d5236466a46e8` ("Serene Starry Night").
- Điểm lệch so với yêu cầu: Stitch tự thêm thanh tab dưới (Dòng chảy, Bầu trời sao, Lưu trữ, Cài đặt), nút hồ sơ và dòng "Capsule Stream", biểu tượng logo bị lỗi hình, nút (+) bị thanh tab che. Cần loại bỏ khi làm bản chính thức (app chỉ có màn Chính + nút Lưu trữ, không có tab).

---

## Phong cách 2: Giấy thư hoài niệm (chủ đề sáng ấm)

**Mô tả.** Giao diện như lá thư, tem và album ảnh cũ: nền kem, nét vẽ tay, con dấu sáp đóng lên hộp sẵn sàng mở. Gợi đúng tinh thần "thư gửi chính mình" và hoài niệm, riêng tư và thủ công thay vì công nghệ.

**Bảng màu và tỷ lệ tương phản:**

| Vai trò | Mã | Tương phản | Ghi chú |
|---------|----|-----------|---------|
| Nền (giấy kem) | `#FBF5EA` | | |
| Bề mặt (thẻ) | `#FFFFFF` | | viền `#E3D5BC` |
| Chữ chính | `#3B2A20` | 12,58:1 trên nền; 13,65:1 trên bề mặt | Đạt AA, AAA |
| Chữ phụ | `#6B5646` | 6,36:1 trên nền; 6,90:1 trên bề mặt | Đạt AA |
| Màu nhấn (đất nung) | `#B4532A` | 4,59:1 trên nền | Đạt AA; chữ trắng trên nút đất nung 4,99:1 |
| Lỗi | `#B3261E` | 6,02:1 trên nền | |
| Thành công | `#2E7D32` | 4,72:1 trên nền | |
| Cảm xúc | `#B83E5A` | 5,42:1 trên bề mặt | Trái tim |
| Mục tiêu | `#2F7D6B` | 4,92:1 trên bề mặt | Cờ |
| Kỷ niệm | `#9A5F0E` (đã đậm hơn bản gửi Stitch `#A66A12` chỉ đạt 4,48:1) | 5,23:1 trên bề mặt; 4,82:1 trên nền | Máy ảnh |
| Quyết định | `#4A5FA8` | 6,01:1 trên bề mặt | La bàn |

**Phông.** Tiêu đề và số đếm ngược dùng Lora 600–700 (có chân, như chữ in cũ); nội dung và nhãn dùng Be Vietnam Pro 400/600 để đọc rõ trên điện thoại.

**Hình khối.** Bo góc 14, viền nâu nhạt 1 pt, bóng mềm nhẹ (`0 2 8 rgba(59,42,32,0.08)`). Lề 16–20. Hộp `ready` có viền đất nung dày hơn và con dấu sáp.

**Biểu tượng và hình hộp.** Biểu tượng nét như vẽ tay trong khung nhãn dán; hộp là chiếc hộp giấy/hộp thư có dây buộc và con dấu sáp. Có thể thêm kết cấu chấm giấy rất nhẹ.

**Hoạt ảnh.** Mở hộp: dây tuột, con dấu sáp nứt, nắp lật; ăn mừng bằng cánh giấy và pháo giấy màu ấm; hoài niệm phát huy tốt nhất (ánh vàng, ảnh polaroid hiện dần).

**Ưu điểm.** Khác biệt rõ với app thường thấy, dễ đọc ban ngày, ít tốn tài nguyên, bóng và viền đơn giản dễ làm.
**Nhược điểm.** Ít "năng lượng" cho khoảnh khắc ăn mừng; phông có chân ở cỡ nhỏ kèm dấu tiếng Việt kém dễ đọc hơn phông không chân, nên giới hạn Lora cho tiêu đề và số lớn.
**Rủi ro React Native.** Thấp. Cần chú ý chiều cao dòng của Lora để dấu không bị cắt; kết cấu giấy dùng ảnh nền tĩnh nhẹ.

### Ảnh xem trước
- Màn hình Chính: `design/stitch/style-proposals/style-2-home.png`
- Hiệu ứng chúc mừng: chưa sinh (lần sinh đầu bị quá thời gian; lần thử lại chỉ xong màn Chính, chưa kịp thử màn chúc mừng).
- Stitch: screen Chính `fafdfdd313ab477e9bd287a2706a6a02`; không có hệ thiết kế riêng (Stitch không gắn).
- Điểm lệch: Stitch xuất khung rộng 2560 (loại DESKTOP) dù yêu cầu di động; nội dung vẫn bố cục cột hẹp ở giữa nên đủ để đánh giá phong cách. Dòng phụ "Lá thư gửi tương lai", "6 hộp" và "HỘP #01" là Stitch tự thêm; cần loại bỏ ("HỘP #01" không có trong `home.md`).

---

## Phong cách 3: Kẹo màu hiện đại (chủ đề sáng tươi)

**Mô tả.** Hình khối tròn mập, màu bão hòa, hộp như hộp quà 3D vui mắt, nút bấm có cảm giác nảy. Biến việc chờ đợi thành niềm háo hức mở quà, hợp người dùng trẻ và loại hộp Mục tiêu.

**Bảng màu và tỷ lệ tương phản:**

| Vai trò | Mã | Tương phản | Ghi chú |
|---------|----|-----------|---------|
| Nền | `#F5F6FF` | | |
| Bề mặt | `#FFFFFF` | | |
| Chữ chính | `#1E1B3A` | 15,32:1 trên nền; 16,50:1 trên bề mặt | Đạt AA, AAA |
| Chữ phụ | `#55557A` | 6,58:1 trên nền; 7,08:1 trên bề mặt | Đạt AA |
| Màu nhấn (tím) | `#5B3FE0` | 6,04:1 trên nền | Chữ trắng trên nút tím 6,50:1 |
| Lỗi | `#C62828` | 5,22:1 trên nền | |
| Thành công | `#1B7F4B` | 4,66:1 trên nền | |
| Cảm xúc | `#E0457B` | 3,96:1 trên bề mặt | Chỉ dùng cho biểu tượng, khối màu (cần 3:1); **không** dùng làm chữ nhỏ |
| Mục tiêu | `#0E8F7E` | 4,00:1 trên bề mặt | như trên |
| Kỷ niệm | `#D9730D` | 3,28:1 trên bề mặt | như trên |
| Quyết định | `#2F6FED` | 4,55:1 trên bề mặt | Đạt AA cả làm chữ |

Ràng buộc quan trọng: ở phương án này chữ trên khối màu loại hộp luôn dùng `#1E1B3A` (4,12–5,03:1 trên cam/ngọc; **chỉ 3,63:1 trên xanh dương**, nên trên khối xanh dương hãy dùng chữ trắng 4,70:1 hoặc nền nhạt 12%). Phải đặt tên loại bằng chữ kèm biểu tượng (đã yêu cầu trong `home.md`).

**Phông.** Nunito 800 cho tiêu đề, 600–700 cho nội dung. Nunito chữ tròn, thân thiện, dấu tiếng Việt rõ.

**Hình khối.** Bo góc thẻ 28, nút dạng viên thuốc, nút chính có "gờ" dưới 3–4 pt tạo cảm giác bấm nảy, bóng màu mềm (`0 10 24 -4 rgba(91,63,224,0.08)`).

**Biểu tượng và hình hộp.** Biểu tượng tô khối, hộp quà 3D đất sét có nắp và nơ, mỗi loại một màu.

**Hoạt ảnh.** Nắp hộp bật tung, pháo giấy nhiều màu, nảy lò xo mạnh tay; hợp khoảnh khắc ăn mừng.

**Ưu điểm.** Vui, dễ nhớ, hoạt ảnh ăn mừng rực rỡ nhất, 4 màu loại hộp khác biệt rõ.
**Nhược điểm.** Ít chiều sâu cảm xúc cho loại Cảm xúc/Kỷ niệm (dễ thấy trẻ con khi nội dung nghiêm túc, như quyết định lớn); ba màu loại hộp chưa đủ tương phản cho chữ nhỏ.
**Rủi ro React Native.** Cao nhất. Hộp quà 3D cần 4 bộ ảnh minh họa tách lớp (SVG hoặc Lottie), nhiều lớp bóng màu làm nặng danh sách; "gờ" nút làm bằng `View` lồng nhau; bóng màu không đồng nhất trên Android.

### Ảnh xem trước
- Màn hình Chính: `design/stitch/style-proposals/style-3-home.png`
- Hiệu ứng chúc mừng: `design/stitch/style-proposals/style-3-celebration.png`
- Stitch: screen Chính `5f5ad10d50dd4c5aabd907cbf22a78cd`; screen Chúc mừng `3392e0366f1044509d47804e50f37c4e`; hệ thiết kế `assets/9aaf04ea1aa142518e0768caaf407d9a` ("Candy Modern FutureBoxes").
- Điểm lệch: Stitch đổi phông thành Nunito Sans (gần Nunito, vẫn hỗ trợ tiếng Việt); màn Chúc mừng xuất khung rộng 2560 (loại DESKTOP) dù yêu cầu di động.

---

## Stitch

- Dự án: **"FutureBoxes – Đề xuất phong cách"**, project ID **`214102381274553632`** (riêng tư).
- Ghi chú công cụ: `list_screens` trả về rỗng dù đã có màn hình (tên màn hình lấy từ kết quả sinh); lần sinh màn Chính phong cách 2 đầu tiên bị quá thời gian và không để lại màn hình, đã sinh lại thành công; ảnh tải về ở dạng base64 và được giải mã thành `.png`.
- Một số màn do Stitch xuất khung DESKTOP (2560x2048) thay vì mobile 780 rộng; không ảnh hưởng đánh giá phong cách nhưng cần chỉ định lại khi làm toàn bộ màn hình.

## Bảng so sánh nhanh

| Tiêu chí | 1. Đêm sao | 2. Giấy thư | 3. Kẹo màu |
|----------|-----------|-------------|-------------|
| Hợp tính chất "thư cho tương lai, riêng tư, hoài niệm" | 4/5 | 5/5 | 2/5 |
| Điểm nhấn hoạt ảnh mở/ăn mừng | 5/5 | 4/5 | 5/5 |
| Tương phản/trợ năng | Rất tốt (mọi màu ≥ 7,4:1) | Tốt (≥ 4,5:1 sau chỉnh Kỷ niệm) | Hạn chế (3 màu loại hộp < 4,5:1) |
| Phân biệt 4 loại hộp | Rõ | Rõ nhưng màu tối gần nhau | Rõ nhất |
| Độ khó làm bằng RN | Trung bình | Thấp | Cao |
| Công sức tạo hình minh họa | Trung bình | Trung bình | Cao |
| Cần chủ đề sáng sau này | Có | Không (đã sáng) | Không |

## Khuyến nghị

Chọn **Phong cách 1: Đêm sao thư thả**, kèm điều chỉnh sau khi chọn:

1. Hợp nhất với cảm xúc cốt lõi (chờ đợi, hồi hộp, mở bất ngờ) và là phương án có hoạt ảnh mở hộp và ăn mừng đẹp nhất mà vẫn chỉ cần `opacity`/`transform` (60 FPS).
2. Tương phản cao nhất: mọi màu loại hộp đều trên 7:1 nên dùng được cả làm chữ, hợp yêu cầu WCAG AA mà không phải chỉnh màu.
3. Chi phí làm bằng React Native vừa phải (nền sao tĩnh, vầng sáng thay bằng viền và gradient).

Nếu ưu tiên **dễ đọc ban ngày và tinh thần hoài niệm**, phương án thay thế tốt nhất là **Phong cách 2** (rủi ro kỹ thuật thấp nhất). Có thể kết hợp: lấy khung Phong cách 1, mượn chi tiết con dấu sáp của Phong cách 2 cho hộp `ready`. Không khuyến nghị Phong cách 3 cho v1 vì chi phí hình minh họa cao và tương phản của màu loại hộp chưa đủ cho chữ nhỏ.

Việc cần người dùng quyết: (a) chọn 1 phong cách; (b) chấp nhận chủ đề tối làm mặc định hay muốn thêm bản sáng (đã chốt trước là một chủ đề, cấu trúc token để thêm sau); (c) có muốn pha trộn chi tiết giữa hai phong cách không.
