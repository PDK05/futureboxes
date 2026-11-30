# Hộp thoại "Bỏ hộp đang soạn?"

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Hộp thoại*: khung nhỏ nổi giữa màn hình, chặn thao tác phía sau cho đến khi chọn, ví dụ hỏi "Bỏ hộp đang soạn?".
> - *Hành động hủy bỏ dữ liệu (nút nguy hiểm)*: nút làm mất dữ liệu, thường có kiểu hiển thị cảnh báo riêng, ví dụ nút "Bỏ".

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (hộp thoại xác nhận) |
| **Mục đích** | Hỏi lại khi người dùng thoát biểu mẫu tạo hộp lúc đã nhập dữ liệu, vì không lưu bản nháp. |
| **Tính năng / AC** | F4: AC 4.9 |
| **Luồng liên quan** | `design/flows/F4-create-capsule.md` (E11, GĐ4.1), `F7-notification-open.md` (E7) |

## 1. Bố cục

```
+--------------------------------+
|  (màn hình bị phủ mờ)          |
|     +--------------------+     |
|     |  Bỏ hộp đang soạn? |     |
|     |  Nội dung bạn đã   |     |
|     |  nhập sẽ bị mất.   |     |
|     |                    |     |
|     | [ Ở lại ]  [ Bỏ ]  |     |
|     +--------------------+     |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Tiêu đề | "Bỏ hộp đang soạn?" (nguyên văn PRD, AC 4.9) | Tĩnh. |
| 2 | Nội dung | "Nội dung bạn đã nhập sẽ bị mất." (đề xuất) | Tĩnh. |
| 3 | Nút "Ở lại" | "Ở lại" (nút an toàn, là nút mặc định) | Đóng hộp thoại, trở lại biểu mẫu. |
| 4 | Nút "Bỏ" | "Bỏ" (kiểu cảnh báo) | Xóa dữ liệu đang soạn, hủy luồng tạo hộp, về `home.md` (hoặc điều hướng tiếp theo nếu hộp thoại xuất hiện vì chạm thông báo). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Ở lại", chạm vùng mờ bên ngoài, phím quay lại Android | Đóng hộp thoại, ở lại biểu mẫu. |
| Chạm "Bỏ" | Bỏ dữ liệu, rời luồng tạo hộp. |
| Chạm thông báo "sẵn sàng" của hộp khác khi đang soạn (luồng F7, E7) | Hộp thoại này hiện trước; chọn "Bỏ" thì tiếp tục điều hướng tới hộp trong thông báo, chọn "Ở lại" thì hủy việc điều hướng. |

## 4. Hoạt ảnh & phản hồi

- Hiện: mờ dần + phóng từ 95% lên 100% trong 150 ms; vùng phủ mờ hiện dần.
- Đóng: mờ dần 120 ms.
- Phản hồi rung: một xung cảnh báo nhẹ khi hộp thoại hiện; chọn "Ở lại" hay "Bỏ" không rung thêm.
- Bật "Giảm chuyển động": chỉ mờ dần.

## 5. Điều hướng

- **Vào từ:** `create-capsule.md` (nút quay lại, vuốt quay lại, phím quay lại Android khi đã có dữ liệu).
- **Đi tới:** đóng về `create-capsule.md`, hoặc rời luồng về `home.md`.
- **Nút Quay lại:** như "Ở lại".

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Mặc định | Như mục 1. |
| Đang tải / Lỗi / Trống | Không áp dụng. |

Không hiện hộp thoại này nếu biểu mẫu chưa có dữ liệu (xem định nghĩa "đã có dữ liệu" ở `create-capsule.md`, mục 3).

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Khi hiện: tiêu điểm trình đọc màn hình vào tiêu đề, nội dung phía sau bị ẩn khỏi trình đọc (chế độ hộp thoại).
- Hai nút cao tối thiểu 48 pt; khi chữ lớn xếp dọc ("Ở lại" ở trên).
- Nút "Bỏ" kiểu cảnh báo không chỉ bằng màu: nhãn chữ rõ nghĩa, nhãn trợ năng "Bỏ hộp đang soạn".
- Vùng chạm vùng mờ không phải thao tác duy nhất (có nút "Ở lại").
- Tương phản chữ 4,5:1.

## 8. Ghi chú cho bước Stitch (2.3)

Một khung hình hộp thoại giữa màn hình trên nền biểu mẫu bị phủ mờ. Hai nút cạnh nhau: "Ở lại" (nút phụ/viền), "Bỏ" (kiểu cảnh báo, nhưng không quá đỏ gắt). Dùng chung kiểu hộp thoại với `dialog-confirm-lock.md` và `dialog-delete-capsule.md` (thành phần "Hộp thoại xác nhận", xem README).

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-D1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Dòng nội dung "Nội dung bạn đã nhập sẽ bị mất." là đề xuất (PRD chỉ quy định tiêu đề).
