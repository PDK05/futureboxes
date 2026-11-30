# Giải thích trước khi xin quyền thông báo

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Quyền gửi thông báo*: sự cho phép của người dùng để ứng dụng hiện thông báo, ví dụ iOS hỏi "FutureBoxes muốn gửi thông báo cho bạn".
> - *Màn hình giải thích trước (primer)*: màn hình ngắn của ứng dụng nói lý do cần quyền trước khi hộp thoại hệ điều hành hiện, vì hộp thoại hệ điều hành thường chỉ hỏi được một lần.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (tấm giữa màn hình hoặc tấm trượt đáy), chỉ hiện một lần |
| **Mục đích** | Giải thích vì sao cần thông báo trước khi hệ điều hành hỏi quyền, để tăng khả năng người dùng đồng ý. |
| **Tính năng / AC** | F7: AC 7.1; F5 (bước 5) |
| **Luồng liên quan** | `design/flows/F5-lock-capsule.md` (GĐ5.3, E7, E8) |

## 1. Bố cục

```
+--------------------------------+
|  (nền lưu hộp đang chạy)       |
|================================|
|            -----               |
|         [Hình chuông]          |
|                                |
|   Bật thông báo để không bỏ    |
|   lỡ hộp của bạn               |
|   Khi đến giờ mở, FutureBoxes  |
|   sẽ báo cho bạn ngay cả khi   |
|   ứng dụng đang đóng.          |
|                                |
|         [ Tiếp tục ]           |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Hình minh họa | Chuông kèm hộp | Trang trí. |
| 2 | Tiêu đề | "Bật thông báo để không bỏ lỡ hộp của bạn" (đề xuất) | Tĩnh. |
| 3 | Mô tả | "Khi đến giờ mở, FutureBoxes sẽ báo cho bạn ngay cả khi ứng dụng đang đóng." (đề xuất) | Tĩnh. |
| 4 | Nút "Tiếp tục" | "Tiếp tục" | Đóng tấm này và hiện hộp thoại xin quyền của hệ điều hành. Kết quả (cho phép hoặc từ chối) được xử lý theo luồng F5, rồi chạy `lock-animation.md` (hoạt ảnh đóng hộp). |

Không có nút "Để sau" (xem GĐ-N1).

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Tiếp tục" | Hiện hộp thoại quyền của hệ điều hành. Cho phép: đặt lịch thông báo. Từ chối: ghi nhận không có thông báo, chuẩn bị biểu ngữ nhắc nhẹ ở Màn hình Chính. |
| Chạm vùng ngoài, kéo xuống, phím quay lại Android | Coi như chạm "Tiếp tục" (hộp đã được lưu xong, tấm này chỉ là bước ngắn trước khi hệ điều hành hỏi quyền, không có đường quay lại). |

## 4. Hoạt ảnh & phản hồi

- Hiện: trượt từ đáy 250 ms; chuông lắc nhẹ một lần (khoảng 600 ms) sau khi hiện.
- Không dùng phản hồi rung.
- Bật "Giảm chuyển động": hiện bằng mờ dần, chuông không lắc.

## 5. Điều hướng

- **Vào từ:** `lock-animation.md` (sau khi lưu hộp thành công và quyền thông báo ở trạng thái "chưa hỏi"). Hiện tối đa một lần cho cả đời ứng dụng (GĐ5.3).
- **Đi tới:** hộp thoại quyền của hệ điều hành, rồi tiếp tục phần hoạt ảnh của `lock-animation.md`.
- **Nút Quay lại:** như "Tiếp tục".

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Mặc định | Như mục 1. |
| Quyền đã cấp hoặc đã từ chối từ trước | Không hiện (bỏ qua màn hình này; đã từ chối thì sau khi khóa hiện biểu ngữ có nút "Mở Cài đặt" ở Màn hình Chính). |
| Đang tải / Lỗi / Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Tiêu điểm vào tiêu đề; nội dung nền bị ẩn khỏi trình đọc màn hình.
- Nút "Tiếp tục" cao tối thiểu 48 pt; nhãn trợ năng "Tiếp tục để bật thông báo".
- Cỡ chữ lớn: tấm cao hơn, cuộn bên trong khi cần.
- Câu chữ nói rõ lợi ích, không dọa. Tương phản chữ 4,5:1.

## 8. Ghi chú cho bước Stitch (2.3)

Một khung hình: tấm trượt đáy trên nền mờ của màn hình khóa hộp. Hình chuông nổi bật ở giữa, tiêu đề + 2 dòng mô tả, một nút chính. Thân thiện, nhẹ nhàng.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-N1 (đã chốt 2026-11-29):** Chỉ một nút "Tiếp tục" (không có "Để sau"). Nếu cho "Để sau" mà không xin quyền thì lần khóa sau vẫn ở trạng thái "chưa hỏi" nhưng luồng F5 đã chốt chỉ hiện một lần, dễ làm người dùng không bao giờ được xin lại. Đề xuất giữ một nút; người dùng vẫn có thể từ chối ở hộp thoại hệ điều hành.
- **GĐ-N2 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Toàn bộ câu chữ trong màn hình này là đề xuất (PRD chỉ nêu "xin quyền khi cần", AC 7.1).
