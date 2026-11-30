# Lưu trữ (danh sách hộp đã mở)

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Tải theo trang*: lấy dữ liệu từng phần khi cuộn, ví dụ mỗi lần 20 hộp.
> - *Danh sách chỉ vẽ dòng đang thấy (virtualized list)*: danh sách dài chỉ dựng các dòng trên màn hình để vẫn mượt, ví dụ 300 hộp nhưng chỉ dựng khoảng 10 dòng.
> - *Vuốt để xóa*: vuốt một dòng sang trái để hiện nút "Xóa".

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (danh sách cuộn dọc) |
| **Mục đích** | Liệt kê mọi hộp đã mở, mới mở nhất trước, để xem lại và dọn dẹp. |
| **Tính năng / AC** | F11: AC 11.1, 11.2, 11.3, 11.4, 11.6; F12: AC 12.1, 12.4, 12.5; F14: AC 14.2, 14.3, 14.4; F2: AC 2.8 (lối vào) |
| **Luồng liên quan** | `design/flows/F11-archive.md`, `F12-delete-capsule.md` |

## 1. Bố cục

Có hộp:

```
+--------------------------------+
| [<]          Lưu trữ           |
|--------------------------------|
| +----------------------------+ |
| | [icon] Hộp Mục tiêu    Có  | |
| | Tạo ngày 29/11/2026        | |
| | Mở ngày 29/11/2027         | |
| | Hôm nay tôi quyết định...  | |
| | (tối đa 2 dòng)...         | |
| +----------------------------+ |
| | [icon] Hộp Quyết định  4/5 | |
| | ...                        | |
| +----------------------------+ |
|            (cuộn)              |
+--------------------------------+
```

Vuốt dòng sang trái:

```
| ... nội dung dòng ...  [Xóa]   |
```

Trạng thái trống:

```
+--------------------------------+
| [<]          Lưu trữ           |
|                                |
|      [Hình minh họa]           |
|   Chưa có hộp nào được mở      |
|   (dòng phụ)                   |
|     [ Tạo hộp thời gian ]      |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Thanh tiêu đề | "Lưu trữ" + nút quay lại | Quay lại về `home.md`. |
| 2 | Danh sách | Các dòng hộp `opened`, sắp xếp `opened_at` giảm dần (AC 11.1, 11.2); hai hộp cùng `opened_at` thì `created_at` giảm dần (E5) | Cuộn dọc (AC 11.6), tải theo trang (20 hộp mỗi lần), chỉ vẽ dòng đang thấy. |
| 3 | Dòng hộp | Biểu tượng + "Hộp [Loại]" (tên loại), "Tạo ngày [ngày]", "Mở ngày [ngày]", hai dòng đầu văn bản (phần dư thay bằng "…"; bỏ khoảng trắng/xuống dòng đầu, E6), nhãn câu trả lời rút gọn ở bên phải: "Có", "Không", "4/5"; Kỷ niệm không có nhãn (AC 11.3) | Chạm: mở `capsule-detail.md`. Vuốt sang trái: hiện nút "Xóa". |
| 4 | Nút "Xóa" khi vuốt | "Xóa" (nền cảnh báo) | Chạm: mở `dialog-delete-capsule.md`. |
| 5 | Chỉ báo tải thêm | Vòng quay nhỏ ở cuối danh sách | Hiện khi đang tải trang kế. |
| 6 | Khối trạng thái trống | Hình minh họa + "Chưa có hộp nào được mở" (AC 14.2) + dòng phụ "Hộp sẽ xuất hiện ở đây sau khi bạn mở." (đề xuất) + nút "Tạo hộp thời gian" (AC 14.4) | Nút: mở `select-type.md`. |
| 7 | Khối lỗi | "Không tải được Lưu trữ" + nút "Thử lại" | Tải lại. |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm một dòng | Mở `capsule-detail.md` của hộp đó (AC 11.4). |
| Cuộn tới cuối | Tải trang kế tiếp, nối vào danh sách. |
| Vuốt một dòng sang trái | Dòng trượt, lộ nút "Xóa" (AC 12.5). Chạm nút: mở `dialog-delete-capsule.md`. Chạm ngoài dòng/vuốt lại: dòng trở về. |
| Xác nhận xóa | Dòng biến mất có hoạt ảnh; nếu hết hộp thì chuyển sang trạng thái trống; thông báo ngắn "Đã xóa hộp". |
| Nhấn giữ một dòng | Không có gì (không có menu). |
| Chạm nút quay lại, vuốt cạnh trái, phím Android | Về `home.md`. |
| Chạm "Tạo hộp thời gian" (trống) | Mở `select-type.md`. |
| Chạm "Thử lại" | Tải lại. |

## 4. Hoạt ảnh & phản hồi

- Vào màn hình: các dòng hiện lần lượt trễ 30 ms mỗi dòng (tối đa 8 dòng đầu), mờ dần + trượt lên 8 pt; không lặp khi cuộn.
- Chạm dòng: nền dòng đổi màu nhấn 100 ms rồi chuyển trang chuẩn.
- Vuốt để xóa: dòng đi theo ngón tay, nút "Xóa" lộ dần; thả quá một nửa chiều rộng nút thì khóa mở, không thì đóng lại bằng lò xo.
- Xóa xong: dòng thu chiều cao về 0 và mờ trong 250 ms; các dòng dưới trượt lên.
- Tải thêm trang: dòng mới hiện ngay không hoạt ảnh (tránh giật khi cuộn).
- Hộp vừa mở xuất hiện ở đầu danh sách khi quay lại từ Chi tiết sau F9: danh sách được tải mới (E7).
- Bật "Giảm chuyển động": không trượt khi vuốt tự động đóng/mở (vẫn theo ngón tay), bỏ hoạt ảnh vào/ra của dòng.
- Hiệu năng: danh sách dùng cơ chế chỉ vẽ dòng đang thấy, mỗi dòng có chiều cao ước lượng; không tải ảnh trong danh sách (không có ảnh ở dòng).

## 5. Điều hướng

- **Vào từ:** `home.md` (nút "Lưu trữ"); `capsule-detail.md` (quay lại); thông báo F7 hoặc `celebration.md` (danh sách nằm dưới `capsule-detail.md` trong ngăn xếp).
- **Đi tới:** `capsule-detail.md`, `dialog-delete-capsule.md`, `select-type.md` (từ trạng thái trống).
- **Nút Quay lại:** về `home.md`. Ngăn xếp luôn là Chính → Lưu trữ (→ Chi tiết).

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang tải lần đầu | 5 dòng khung chờ; không hiện trạng thái trống. |
| Có hộp | Danh sách như mục 1. |
| Đang tải thêm | Vòng quay ở cuối danh sách. |
| Trống (AC 14.2, 14.3) | Hình minh họa + "Chưa có hộp nào được mở" + "Tạo hộp thời gian". Hiện cả khi Màn hình Chính còn hộp đang khóa. |
| Lỗi truy vấn (E3) | "Không tải được Lưu trữ" + "Thử lại". |
| Dòng của hộp không có câu trả lời (E9, dữ liệu cũ) | Không hiện nhãn câu trả lời ở dòng; xem "Chưa có câu trả lời" ở Chi tiết. |
| Ảnh mất | Không ảnh trong dòng nên không ảnh hưởng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Nhãn trợ năng dòng: "Hộp Mục tiêu. Tạo ngày 29/11/2026. Mở ngày 29/11/2027. Câu trả lời: Có. Hôm nay tôi quyết định... Chạm để xem chi tiết." Hành động tùy chỉnh "Xóa" gắn với dòng cho trình đọc màn hình (thay cho thao tác vuốt, bắt buộc có phương án này).
- Dòng cao tối thiểu 72 pt, toàn dòng chạm được. Nút "Xóa" khi vuốt rộng tối thiểu 72 pt.
- Cỡ chữ động: dòng cao lên; hai dòng xem nhanh giữ nguyên số dòng nhưng cho phép cỡ chữ phóng; ngày tạo và ngày mở có thể xuống dòng.
- Màu loại không phải kênh duy nhất (tên loại + biểu tượng).
- Câu trả lời rút gọn "4/5" có nhãn trợ năng "4 trên 5".
- Tương phản chữ 4,5:1; chữ xem nhanh có thể dùng màu phụ nhưng vẫn đạt 4,5:1.
- Đã xóa hộp cuối cùng: tiêu điểm trình đọc chuyển vào khối trống và đọc "Chưa có hộp nào được mở".
- Ngày hiển thị dạng "29/11/2026", múi giờ thiết bị.

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc: (a) danh sách với 4–5 dòng đủ 4 loại (Mục tiêu "Có", Cảm xúc "Không", Quyết định "4/5", Kỷ niệm không nhãn), (b) một dòng đang vuốt lộ nút "Xóa", (c) trạng thái trống với hình minh họa lớn, (d) khung chờ, (e) lỗi. Mỗi dòng là một thẻ gọn, mật độ thông tin vừa phải, dễ quét. Hình minh họa trống phải hấp dẫn (AC 14.3), cùng họ hình với trạng thái trống của Màn hình Chính nhưng khác nội dung.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-A1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Dòng phụ "Hộp sẽ xuất hiện ở đây sau khi bạn mở." là đề xuất.
- **GĐ-A2:** Nhãn câu trả lời rút gọn ở dòng là phần "có thể kèm" của luồng F11 bước 2; được chọn là có.
- **GĐ-A3:** Không tìm kiếm, không lọc (ngoài phạm vi v1).
- **GĐ-A4:** Kéo để làm mới không dùng (dữ liệu chỉ đổi do chính người dùng).
