# Hộp thoại "Khóa hộp này?"

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Hộp thoại xác nhận*: hộp thoại hỏi lại trước thao tác không hoàn tác được, ví dụ "Khóa hộp này?".
> - *Không hoàn tác*: sau khi làm xong, không có cách lấy lại như cũ, ví dụ hộp đã khóa không xem hay sửa được nữa.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (hộp thoại xác nhận) |
| **Mục đích** | Xác nhận lần cuối trước khi khóa; nêu rõ ngày giờ mở và việc không thể xem/sửa/xóa. |
| **Tính năng / AC** | F4: AC 4.8; F5 (bước 1) |
| **Luồng liên quan** | `design/flows/F5-lock-capsule.md` (sơ đồ đầu, E1, E11), `F4-create-capsule.md` |

## 1. Bố cục

```
+--------------------------------+
|  (Xem trước bị phủ mờ)         |
|     +--------------------+     |
|     |  Khóa hộp này?     |     |
|     |  Bạn sẽ không thể  |     |
|     |  xem, sửa hay xóa  |     |
|     |  hộp cho đến       |     |
|     |  08:00 ngày        |     |
|     |  01/12/2027.       |     |
|     |                    |     |
|     | [ Hủy ]  [ Khóa ]  |     |
|     +--------------------+     |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Tiêu đề | "Khóa hộp này?" | Tĩnh. |
| 2 | Nội dung | "Bạn sẽ không thể xem, sửa hay xóa hộp cho đến [giờ] ngày [ngày]." (ngày giờ in đậm) | Tĩnh. |
| 3 | Nút "Hủy" | "Hủy" (nút phụ, mặc định) | Đóng hộp thoại, ở lại `preview-capsule.md`. |
| 4 | Nút "Khóa" | "Khóa" (nút chính) | Kiểm tra lại thời điểm mở; hợp lệ thì chuyển tới `lock-animation.md` (bắt đầu lưu). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Hủy", vùng mờ bên ngoài, phím quay lại Android | Đóng, ở lại Xem trước. |
| Chạm "Khóa" | Hộp thoại đóng; mở `lock-animation.md` ở trạng thái đang lưu. Nút bị vô hiệu ngay sau lần chạm đầu (E11). |
| Chạm "Khóa" nhưng thời điểm mở đã thành quá khứ | Hộp thoại đóng; về `create-capsule.md` với lỗi "Thời điểm mở phải sau hiện tại ít nhất 1 phút" tại trường thời điểm (E1). |

## 4. Hoạt ảnh & phản hồi

- Hiện: mờ dần + phóng 95% → 100% trong 150 ms; đóng: mờ dần 120 ms.
- Phản hồi rung: một xung vừa khi chạm "Khóa" (xác nhận quyết định quan trọng).
- Bật "Giảm chuyển động": chỉ mờ dần.

## 5. Điều hướng

- **Vào từ:** `preview-capsule.md` ("Khóa hộp").
- **Đi tới:** `lock-animation.md` ("Khóa"); `preview-capsule.md` ("Hủy"); `create-capsule.md` (khi thời điểm đã hết hạn).
- **Nút Quay lại:** như "Hủy".

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Mặc định | Như mục 1. |
| Đang lưu | Không hiển thị ở hộp thoại; đã chuyển sang `lock-animation.md`. |
| Đang tải / Lỗi / Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Tiêu điểm trình đọc màn hình vào tiêu đề; nội dung nền bị ẩn khỏi trình đọc. Nội dung được đọc nguyên văn kèm ngày giờ đầy đủ.
- Nút "Khóa": nhãn trợ năng "Khóa hộp, không thể hoàn tác"; cao tối thiểu 48 pt. Không đặt "Khóa" làm nút mặc định có tiêu điểm khi hộp thoại mở; tiêu điểm đầu tiên ở tiêu đề.
- Hai nút xếp dọc khi chữ lớn.
- Ngày giờ không bị cắt khi xuống dòng (cho phép ngắt dòng giữa giờ và ngày).
- Tương phản chữ 4,5:1.

## 8. Ghi chú cho bước Stitch (2.3)

Hộp thoại giữa màn hình trên nền Xem trước bị phủ mờ. Có biểu tượng ổ khóa nhỏ phía trên tiêu đề (tùy chọn). "Khóa" là nút chính; "Hủy" là nút phụ. Ngày giờ in đậm. Cùng khung hộp thoại với hai hộp thoại xác nhận khác.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-K1:** Nội dung hộp thoại viết lại từ câu trong luồng F5 ("Bạn sẽ không thể xem, sửa, xóa đến ngày X") cho tự nhiên hơn, giữ đủ ý và có cả giờ.
