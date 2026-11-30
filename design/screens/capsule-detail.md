# Chi tiết hộp đã mở

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Chỉ xem (read-only)*: hiển thị được nhưng không sửa được, ví dụ câu trả lời tự đánh giá.
> - *Ngăn xếp điều hướng*: các màn hình xếp chồng; nút quay lại bỏ màn hình trên cùng. Chi tiết luôn nằm trên Lưu trữ, và Lưu trữ nằm trên Chính.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (cuộn dọc), dùng chung cho 3 đường vào |
| **Mục đích** | Xem lại toàn bộ hộp đã mở: văn bản, ảnh, câu hỏi và câu trả lời (chỉ xem), ngày tạo/mở; xóa hộp. |
| **Tính năng / AC** | F11: AC 11.4, 11.5, 11.7; F10: AC 10.7 (đích sau hiệu ứng); F12: AC 12.1, 12.2 (điểm vào xóa); F8: AC 8.4 (ảnh) |
| **Luồng liên quan** | `design/flows/F11-archive.md` (bước 3, GĐ11.2, GĐ11.3), `F9-reflection-celebration.md` (bước 7), `F7-notification-open.md`, `F12-delete-capsule.md` |

## 1. Bố cục

```
+--------------------------------+
| [<]                            |
|  [icon] Hộp Mục tiêu           |
|  Tạo ngày 29/11/2026           |
|  Mở ngày 29/11/2027            |
|  Đã chờ 365 ngày               |
|--------------------------------|
|  Nội dung                      |
|  Toàn bộ văn bản ...           |
|                                |
|  Ảnh                           |
|  [img] [img] [img]             |
|                                |
|  Tự đánh giá                   |
|  Bạn đã đạt được mục tiêu      |
|  chưa?                         |
|  Câu trả lời:  Có              |
|                                |
|  [ Xóa hộp ]                   |
+--------------------------------+
```

Quyết định: mục "Câu trả lời" hiện 5 sao, tô đầy số sao đã chọn, kèm "4/5". Kỷ niệm: không có mục "Tự đánh giá".

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút quay lại | Mũi tên "<" | Về `archive.md` (danh sách). |
| 2 | Đầu chi tiết | Biểu tượng + "Hộp [Loại]"; "Tạo ngày [ngày]"; "Mở ngày [ngày]"; "Đã chờ X ngày" (nếu dưới 1 ngày: "Đã chờ chưa đầy 1 ngày") | Tĩnh. |
| 3 | Văn bản | Toàn bộ, giữ nguyên xuống dòng | Cuộn. Chọn/sao chép chữ: có. |
| 4 | Khối ảnh | 1–3 ảnh thu nhỏ; ẩn nếu không có | Chạm: `photo-viewer.md`. |
| 5 | Khối "Tự đánh giá" | Nhãn "Tự đánh giá"; câu hỏi; "Câu trả lời: Có" / "Câu trả lời: Không" / số sao + "4/5" (AC 11.5). Có thể gộp thành "Bạn đã đạt được mục tiêu chưa? — Có" khi đủ chỗ | Chỉ xem, không có thao tác sửa (AC 11.7). Kỷ niệm: không hiện khối này. Dữ liệu cũ thiếu câu trả lời: "Chưa có câu trả lời" (E9). |
| 6 | Nút "Xóa hộp" | "Xóa hộp" (kiểu nguy hiểm, ở cuối nội dung) | Mở `dialog-delete-capsule.md`. Chỉ hộp `opened` mới tới được màn hình này nên luôn có nút (AC 12.1). |

Không có hoạt ảnh mở hộp khi xem lại (luồng F11, bước 3).

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm ảnh | Mở `photo-viewer.md`. |
| Chạm "Xóa hộp" | Mở `dialog-delete-capsule.md`. Xác nhận xong: quay về `archive.md`, dòng đã biến mất, thông báo ngắn "Đã xóa hộp". |
| Chạm nút quay lại, vuốt cạnh trái, phím Android | Về `archive.md`; danh sách tải mới, hộp vừa mở nằm đầu (E7). |
| Quay lại lần nữa | Về `home.md`. |
| Sửa câu trả lời | Không thể (AC 11.7). Không có điều khiển nào có dạng nút chọn trong khối câu trả lời; sao chỉ hiển thị, không chạm được. |

## 4. Hoạt ảnh & phản hồi

- Vào từ danh sách: chuyển trang chuẩn (trượt ngang).
- Vào sau hiệu ứng `celebration.md`: mờ chéo 250 ms; nội dung hiện lần lượt trễ 60 ms mỗi khối (đầu, văn bản, ảnh, tự đánh giá).
- Khối "Tự đánh giá" với câu trả lời: sao/nhãn hiện sau cùng với hiệu ứng nhẹ (mờ dần 200 ms) chỉ khi vừa vào từ `celebration.md` (nhấn mạnh kết quả vừa chọn); khi vào từ danh sách thì hiện tức thì.
- Phản hồi rung: không dùng (trừ xung cảnh báo của hộp thoại xóa).
- Bật "Giảm chuyển động": không dùng hiện lần lượt, hiện tức thì.

## 5. Điều hướng

- **Vào từ:** `archive.md` (chạm một dòng); `celebration.md` (sau hiệu ứng, kể cả nhánh Kỷ niệm); thông báo F7 khi hộp đã `opened`; `open-capsule.md` khi hộp đã `opened` (E2).
- **Đi tới:** `archive.md` (quay lại / sau khi xóa), `photo-viewer.md`, `dialog-delete-capsule.md`.
- **Nút Quay lại:** về `archive.md`. Quy tắc cố định (GĐ11.3): ngăn xếp luôn là Chính → Lưu trữ → Chi tiết, kể cả khi vào từ `celebration.md` hoặc thông báo. Không bao giờ quay về màn hình nội dung hoặc tự đánh giá.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang đọc dữ liệu | Khung chờ cho đầu chi tiết, văn bản (3 dòng), vùng ảnh. |
| Có đủ | Như mục 1. |
| Không có ảnh | Ẩn khối ảnh. |
| Kỷ niệm | Ẩn khối "Tự đánh giá". |
| Thiếu câu trả lời (E9) | Khối "Tự đánh giá" có câu hỏi và dòng "Chưa có câu trả lời". |
| Ảnh mất/hỏng (E4) | Ô ảnh hiện giữ chỗ "Không tải được ảnh"; phần còn lại bình thường. |
| Lỗi đọc hộp hoặc hộp không còn (E10) | Về `archive.md` kèm thông báo ngắn "Không mở được hộp". |
| Đang xóa | Hộp thoại xóa xử lý; nếu lỗi: thông báo "Không xóa được, hãy thử lại". |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Thứ tự đọc: loại, ngày tạo, ngày mở, "Đã chờ", văn bản, ảnh, câu hỏi, câu trả lời, "Xóa hộp".
- Câu trả lời đọc như một câu: "Câu hỏi: Bạn đã đạt được mục tiêu chưa? Câu trả lời: Có." Quyết định đọc "4 trên 5 sao".
- Khối câu trả lời không được gắn vai trò nút/điều khiển để trình đọc màn hình không gợi ý sửa.
- Nút "Xóa hộp": cao tối thiểu 48 pt, cách lề dưới an toàn; nhãn trợ năng "Xóa hộp, sẽ hỏi xác nhận". Khoảng cách tách khỏi nội dung để tránh chạm nhầm.
- Cỡ chữ động: văn bản phóng theo hệ thống, cuộn dọc.
- Tương phản chữ 4,5:1; sao có số để không phụ thuộc màu.
- Ngày giờ dạng "29/11/2026".

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc dài: (a) Mục tiêu có ảnh, câu trả lời "Có"; (b) Quyết định "4/5" sao; (c) Kỷ niệm không khối tự đánh giá; (d) khung chờ. Nút "Xóa hộp" kiểu nguy hiểm nhẹ ở cuối, tách xa nội dung. Bố cục đọc giống màn hình nội dung `open-capsule.md` để người dùng thấy quen, có thêm khối "Tự đánh giá" và dòng "Mở ngày". Cảm giác ấm, như lật lại nhật ký.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-CD1 (đã chốt 2026-11-29):** Nút xóa đặt ở cuối nội dung (không ở thanh tiêu đề) để tránh chạm nhầm; có thể chuyển lên thanh tiêu đề dạng biểu tượng thùng rác nếu thiết kế yêu cầu.
- **GĐ-CD2:** "Đã chờ X ngày" tính từ ngày tạo đến ngày mở.
- **GĐ-CD3 (đã chốt 2026-11-29):** Thông báo ngắn "Đã xóa hộp" sau khi xóa là bổ sung của bước này.
