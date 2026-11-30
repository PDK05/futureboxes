# Màn hình Chính

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Nút nổi*: nút tròn lơ lửng ở góc dưới, luôn thấy khi cuộn, ví dụ nút (+) để tạo hộp.
> - *Khung chờ*: ô xám mờ giữ chỗ trong lúc dữ liệu đang tải, ví dụ 6 ô thay cho 6 thẻ hộp.
> - *Biểu ngữ*: dải thông tin nhỏ ở đầu màn hình, không chặn thao tác, ví dụ "Bật thông báo để biết khi hộp sẵn sàng".
> - *Thẻ hộp*: ô vuông đại diện một hộp trên lưới.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình gốc (điểm xuất phát của mọi luồng) |
| **Mục đích** | Hiện tối đa 6 hộp chưa mở có hạn mở gần nhất; mở hộp `ready`; báo chưa đến giờ khi chạm hộp `locked`; tạo hộp mới; vào Lưu trữ. |
| **Tính năng / AC** | F2: AC 2.1–2.8; F6: AC 6.1–6.4 (đếm ngược, nhãn "Sẵn sàng mở"); F5: AC 5.1–5.3; F14: AC 14.1, 14.3, 14.4 (trạng thái trống) |
| **Luồng liên quan** | `design/flows/F2-home.md`, `F6-capsule-timer.md`, `F5-lock-capsule.md` (biểu ngữ thông báo), `F7-notification-open.md` |

## 1. Bố cục

Có hộp:

```
+--------------------------------+
| FutureBoxes           [Lưu trữ]|  <- thanh tiêu đề
| [Biểu ngữ: Bật thông báo...  x]|  <- chỉ khi chưa có quyền
|                                |
| +------------+ +------------+  |
| | [icon]     | | [icon]     |  |  hàng 1
| | Mục tiêu   | | Cảm xúc    |  |
| | Sẵn sàng mở| | 3 ngày 5 giờ|  |
| |            | | 30 phút    |  |
| +------------+ +------------+  |
| +------------+ +------------+  |  hàng 2
| +------------+ +------------+  |  hàng 3
|                                |
|   và 4 hộp khác đang chờ       |  <- chỉ khi tổng > 6
|                          (+)   |  <- nút nổi
+--------------------------------+
```

Trạng thái trống:

```
+--------------------------------+
| FutureBoxes           [Lưu trữ]|
|                                |
|      [Hình minh họa hộp]       |
|                                |
|  Tạo hộp thời gian đầu tiên    |
|  Viết một lời nhắn cho chính   |
|  bạn trong tương lai.          |
|                                |
|         [ Tạo hộp ]            |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Thanh tiêu đề | Tên "FutureBoxes" bên trái | Tĩnh. |
| 2 | Nút "Lưu trữ" | Biểu tượng kho/lịch sử + chữ "Lưu trữ" (AC 2.8) | Chạm: mở `archive.md`. |
| 3 | Biểu ngữ thông báo | "Bật thông báo để biết khi hộp sẵn sàng" + nút "Mở Cài đặt" + nút đóng (x) | Chỉ hiện khi người dùng chưa cấp quyền gửi thông báo, ngay sau khi khóa hộp (luồng F5, bước 8). "Mở Cài đặt" mở cài đặt thông báo của hệ điều hành. Nút đóng ẩn biểu ngữ cho đến lần mở ứng dụng sau. |
| 4 | Lưới hộp | 2 cột x tối đa 3 hàng = tối đa 6 thẻ (AC 2.1) | Sắp xếp `unlock_at` tăng dần, cùng `unlock_at` thì `created_at` tăng dần (AC 2.2, E4). Gồm cả `locked` và `ready` (AC 2.3). |
| 5 | Thẻ hộp | Xem mục 2.1 | Chạm: xem bảng tương tác. Nhấn giữ: không có gì. |
| 6 | Dòng "và N hộp khác đang chờ" | "và 4 hộp khác đang chờ" (N = tổng số hộp chưa mở trừ 6) | Chỉ hiện khi tổng lớn hơn 6; chỉ là chữ, không chạm được (AC 2.1). Không hiện khi đúng 6 hộp. |
| 7 | Nút nổi (+) | Dấu cộng | Chạm: mở `select-type.md` (AC 2.7). |
| 8 | Khối trạng thái trống | Hình minh họa + "Tạo hộp thời gian đầu tiên" + nút "Tạo hộp" | Nút: mở `select-type.md` (AC 14.1, 14.4). |

### 2.1 Thẻ hộp

| Phần | Nội dung | Ghi chú |
|------|----------|---------|
| Biểu tượng loại | Biểu tượng riêng cho 4 loại (Cảm xúc, Mục tiêu, Kỷ niệm, Quyết định) | AC 2.4. Mỗi loại một màu và một hình khác nhau (không dựa riêng vào màu). |
| Tên loại | "Cảm xúc" / "Mục tiêu" / "Kỷ niệm" / "Quyết định" | Chữ phụ, giúp người mù màu và trình đọc màn hình. |
| Dòng trạng thái | `locked`: đếm ngược theo AC 6.1/6.3: "3 ngày 5 giờ 30 phút" hoặc "5:30:45". `ready`: nhãn "Sẵn sàng mở" | Không hiện văn bản hay ảnh của hộp (F2, bước 2). |
| Dấu hiệu `ready` | Thẻ có viền/độ nổi/ánh sáng nhẹ khác thẻ `locked` | Ngoài chữ "Sẵn sàng mở", cần một dấu hiệu hình ảnh để nhìn lướt cũng nhận ra. |

Chuỗi đếm ngược dài nhất là "3650 ngày 0 giờ 0 phút" (22 ký tự). Trên máy rộng 360 pt, mỗi thẻ rộng khoảng 156 pt (lề ngoài 16, khoảng cách giữa 2 cột 12). Quy tắc hiển thị:
- Dòng đếm ngược cho phép xuống tối đa 2 dòng, ngắt dòng tại khoảng trắng (không cắt giữa số và đơn vị), chiều cao thẻ tối thiểu đủ cho 2 dòng.
- Giới hạn phóng chữ trong thẻ ở mức 130% so với cỡ chữ hệ thống (để lưới không vỡ); ngoài thẻ vẫn phóng theo hệ thống. Nhãn trợ năng của thẻ luôn đọc đủ nội dung (xem mục 7).
- Không dùng dấu "..." cắt chuỗi đếm ngược.

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm thẻ `ready` | Mở `open-capsule.md` (AC 2.5). Trạng thái được tính lại lúc chạm, không dựa vào chữ đang hiện. |
| Chạm thẻ `locked` | Mở `locked-capsule-sheet.md` với ngày giờ mở và đếm ngược (AC 2.6, 5.1). Không mở chi tiết, không hiện nội dung. |
| Chạm thẻ đúng lúc đếm ngược về 0 | Tính lại trạng thái: đã đến giờ thì mở hộp, chưa thì hiện tấm thông tin (E3). |
| Nhấn giữ thẻ | Không có gì (không có thao tác sửa/xóa hộp chưa mở, AC 5.2, 5.3). |
| Chạm nút nổi (+) hoặc nút "Tạo hộp" | Mở `select-type.md`. Chỉ điều hướng một lần dù chạm nhanh nhiều lần (E7). |
| Chạm "Lưu trữ" | Mở `archive.md`. |
| Chạm "Mở Cài đặt" ở biểu ngữ | Mở cài đặt thông báo của hệ điều hành. |
| Chạm (x) ở biểu ngữ | Ẩn biểu ngữ. |
| Kéo xuống để làm mới | Không dùng (dữ liệu tự cập nhật). |

Màn hình tự làm mới khi: quay lại từ màn hình khác, ứng dụng trở về tiền cảnh, sau khi khóa hộp mới, sau khi mở xong hộp.

## 4. Hoạt ảnh & phản hồi

- **Một đồng hồ chung** cập nhật mọi thẻ: nhịp mỗi giây nếu có thẻ còn dưới 1 ngày, ngược lại nhịp vào đầu mỗi phút (F6). Số đếm đổi không có hoạt ảnh (chỉ thay chữ) để tránh nhấp nháy.
- **Thẻ chuyển `locked` → `ready`:** chữ đổi sang "Sẵn sàng mở" bằng mờ chéo 250 ms; thẻ nhận dấu hiệu `ready` bằng hiệu ứng nhấp nháy sáng một lần (khoảng 600 ms); sau đó thẻ có nhịp "thở" rất nhẹ lặp lại (chu kỳ khoảng 3 giây, chỉ biến đổi độ sáng/viền, không đổi kích thước); chỉ 3 thẻ `ready` đầu tiên có nhịp "thở" để tránh rối mắt và tiết kiệm pin. Hộp `ready` luôn đứng đầu lưới nên đổi vị trí lên đầu: thẻ trượt 300 ms (hoạt ảnh bố cục).
- **Vào lưới lần đầu:** các thẻ hiện lần lượt, trễ mỗi thẻ 40 ms, mờ dần + trượt lên 8 pt (tối đa 6 thẻ, tổng dưới 500 ms). Không lặp lại khi cập nhật đồng hồ.
- **Hộp mới vừa khóa:** thẻ mới nảy nhẹ khi xuất hiện (sau hoạt ảnh khóa).
- **Chạm thẻ:** thu nhỏ còn 97% trong 100 ms rồi trở lại (phản hồi nhấn). Chạm thẻ `ready`: rung nhẹ.
- **Nút nổi:** khi trống không hiện (xem GĐ-H1).
- Bật "Giảm chuyển động": bỏ thị sai/nảy/nhịp "thở"; chỉ giữ mờ chéo ngắn; dấu hiệu `ready` là viền cố định.
- Mục tiêu 60 FPS: chỉ dùng biến đổi `transform`/`opacity` chạy trên luồng giao diện; không cập nhật cả danh sách mỗi giây (chỉ thành phần dòng đếm ngược tự đăng ký đồng hồ chung).

## 5. Điều hướng

- **Vào từ:** `launch.md` (đã qua giới thiệu), `onboarding.md`, `archive.md` (nút quay lại), `lock-animation.md` (sau khi khóa, thay thế ngăn xếp tạo hộp), thông báo F7 khi hộp `locked` hoặc không tồn tại.
- **Đi tới:** `select-type.md`, `archive.md`, `open-capsule.md`, `locked-capsule-sheet.md`.
- **Nút Quay lại:** thoát ứng dụng (đây là màn hình gốc).
- **Từ thông báo:** hộp không tồn tại → Màn hình Chính + thông báo ngắn "Hộp này không còn tồn tại"; hộp còn `locked` → Màn hình Chính + `locked-capsule-sheet.md` (tiêu đề "Chưa đến giờ mở").

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang tải lần đầu | 6 khung chờ hình thẻ (lưới 2 x 3); không hiện trạng thái trống. Nút "Lưu trữ" và nút nổi vẫn dùng được. |
| Trống (AC 14.1) | Hình minh họa + "Tạo hộp thời gian đầu tiên" + nút "Tạo hộp". Vẫn giữ nút "Lưu trữ" (kể cả khi Lưu trữ có hộp). |
| Có 1–6 hộp | Lưới với đúng số thẻ; ô trống không vẽ. |
| Hơn 6 hộp | 6 thẻ + dòng "và N hộp khác đang chờ". |
| Lỗi truy vấn (E6) | Khối lỗi ở giữa: "Không tải được hộp thời gian" + nút "Thử lại"; nút nổi vẫn dùng được. |
| Chưa có quyền thông báo | Biểu ngữ ở đầu (xem thành phần 3). |
| Hộp `locked` | Thẻ có đếm ngược, không có nội dung. |
| Hộp `ready` | Thẻ có nhãn "Sẵn sàng mở" + dấu hiệu nổi bật. |
| Thông báo ngắn | "Hộp này không còn tồn tại" (từ thông báo F7), "Không mở được hộp" (từ F8). |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Nhãn trợ năng thẻ `locked`: "Hộp Mục tiêu, đang khóa, còn 3 ngày 5 giờ 30 phút. Chạm để xem ngày giờ mở." Thẻ `ready`: "Hộp Mục tiêu, sẵn sàng mở. Chạm để mở." Không đọc từng giây: đồng hồ giây của thẻ ẩn khỏi trình đọc màn hình (chỉ đọc giá trị khi người dùng chạm vào thẻ), tránh đọc liên tục.
- Khi thẻ đổi sang `ready`: thông báo trợ năng một lần "Một hộp đã sẵn sàng để mở" (vùng thông báo `polite`).
- Thứ tự duyệt của trình đọc màn hình: tiêu đề, nút Lưu trữ, biểu ngữ (nếu có), các thẻ theo thứ tự lưới (trái sang phải, trên xuống dưới), dòng "và N hộp khác", nút nổi.
- Vùng chạm: thẻ lớn hơn 44 pt; nút nổi tối thiểu 56 x 56 pt; nút "Lưu trữ" tối thiểu 44 x 44 pt (dùng vùng chạm mở rộng nếu biểu tượng nhỏ).
- Nút nổi không che thẻ cuối: dành khoảng đệm dưới lưới bằng chiều cao nút + lề; luôn nằm trong vùng an toàn phía dưới.
- Màu loại hộp không phải kênh thông tin duy nhất (có tên loại + hình biểu tượng riêng). Tương phản chữ trên thẻ 4,5:1; nhãn "Sẵn sàng mở" không chỉ khác màu mà còn khác dấu hiệu hình ảnh.
- Cỡ chữ động: lưới giữ 2 cột; khi phóng chữ tối đa thẻ cao lên, toàn màn hình cuộn dọc được.
- Cuộn: bình thường vừa màn hình, nhưng phải cuộn được khi cỡ chữ lớn hoặc màn hình nhỏ.
- Màn hình rộng/máy tính bảng: lưới vẫn 2 cột, giới hạn chiều rộng nội dung ở khoảng 600 pt, căn giữa (đề xuất; v1 ưu tiên điện thoại dọc).

## 8. Ghi chú cho bước Stitch (2.3)

Thiết kế ít nhất 5 khung hình dọc: (1) lưới đầy 6 thẻ gồm cả thẻ `ready` và `locked` ở các mức đếm ngược khác nhau ("3650 ngày 0 giờ 0 phút", "5:30:45", "0:00:45") cùng dòng "và 4 hộp khác đang chờ"; (2) trạng thái trống có hình minh họa lớn; (3) khung chờ; (4) lỗi truy vấn; (5) có biểu ngữ thông báo. Thể hiện rõ 4 màu/biểu tượng loại, thẻ `ready` nổi hơn thẻ `locked`. Nút nổi (+) ở góc dưới bên phải; nút "Lưu trữ" ở góc trên bên phải.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-H1 (đã chốt 2026-11-29):** Ở trạng thái trống ẩn nút nổi (+) vì đã có nút "Tạo hộp" cùng chức năng; AC 2.7 vẫn thỏa khi có hộp. Nếu muốn nút nổi luôn hiện: bỏ ẩn, không ảnh hưởng luồng.
- **GĐ-H2 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Câu chữ phụ "Viết một lời nhắn cho chính bạn trong tương lai." và nhãn nút "Tạo hộp" là đề xuất (PRD chỉ quy định "Tạo hộp thời gian đầu tiên").
- **GĐ-H3 (đã chốt 2026-11-29):** Biểu ngữ thông báo chỉ hiện ngay sau khi khóa hộp (kể cả mở lại ứng dụng khi quyền vẫn chưa cấp, hiện lại một lần mỗi lần mở ứng dụng), đóng bằng (x), không lưu lựa chọn đã đóng giữa các lần mở.
- **GĐ-H4:** Biểu ngữ "Hộp đã sẵn sàng" trong ứng dụng khi đang ở tiền cảnh (luồng F6/F7) do hệ điều hành hiện qua cơ chế thông báo; ứng dụng không vẽ biểu ngữ riêng, chỉ đổi nhãn thẻ.
