# Hộp thoại "Xóa hộp này?"

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Nút nguy hiểm*: nút thực hiện thao tác phá hủy dữ liệu, có kiểu hiển thị cảnh báo, ví dụ nút "Xóa" màu cảnh báo.
> - *Vuốt để xóa*: vuốt một dòng sang trái để hiện nút "Xóa" (AC 12.5).

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (hộp thoại xác nhận) |
| **Mục đích** | Xác nhận trước khi xóa vĩnh viễn một hộp đã mở và các ảnh của nó. |
| **Tính năng / AC** | F12: AC 12.1, 12.2, 12.3, 12.4 |
| **Luồng liên quan** | `design/flows/F12-delete-capsule.md` |

## 1. Bố cục

```
+--------------------------------+
|  (Lưu trữ / Chi tiết bị phủ mờ)|
|     +--------------------+     |
|     |  Xóa hộp này?      |     |
|     |  Thao tác không    |     |
|     |  thể hoàn tác.     |     |
|     |                    |     |
|     | [ Hủy ]   [ Xóa ]  |     |
|     +--------------------+     |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Tiêu đề | "Xóa hộp này?" (PRD AC 12.2) | Tĩnh. |
| 2 | Nội dung | "Thao tác không thể hoàn tác." (PRD AC 12.2). Có thể thêm dòng phụ "Ảnh của hộp cũng sẽ bị xóa khỏi máy." (đề xuất, AC 12.3). | Tĩnh. |
| 3 | Nút "Hủy" | "Hủy" (nút phụ, mặc định) | Đóng hộp thoại, không đổi gì. |
| 4 | Nút "Xóa" | "Xóa" (nút nguy hiểm) | Xóa trong cơ sở dữ liệu, rồi xóa thư mục ảnh, rồi cập nhật giao diện (xem tương tác). Vô hiệu ngay sau lần chạm đầu (E7). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Hủy", vùng mờ, phím quay lại Android | Đóng hộp thoại. Dòng vuốt dở trở về vị trí cũ (E2). |
| Chạm "Xóa" (từ danh sách) | Hộp thoại đóng; dòng biến mất khỏi `archive.md` với hoạt ảnh gỡ; thông báo ngắn "Đã xóa hộp". Hộp cuối cùng bị xóa: hiện trạng thái trống của Lưu trữ. |
| Chạm "Xóa" (từ Chi tiết) | Hộp thoại đóng; quay về `archive.md` (danh sách), dòng đã biến mất; thông báo ngắn "Đã xóa hộp" (GĐ12.3 của luồng). |
| Xóa trong cơ sở dữ liệu lỗi | Hộp thoại đóng; thông báo "Không xóa được, hãy thử lại"; hộp vẫn còn nguyên. |
| Xóa tệp ảnh lỗi | Không báo người dùng; coi như đã xóa (F1 dọn thư mục thừa sau). |

Hộp thoại chỉ có thể mở cho hộp `opened`. Hộp `locked`/`ready` không có điểm vào nào tới hộp thoại này (AC 12.1).

## 4. Hoạt ảnh & phản hồi

- Hiện: mờ dần + phóng 95% → 100% trong 150 ms; đóng 120 ms.
- Dòng bị xóa trong danh sách: thu chiều cao về 0 và mờ trong 250 ms, các dòng dưới trượt lên.
- Phản hồi rung: một xung cảnh báo khi hộp thoại hiện; một xung nhẹ khi xóa xong.
- Bật "Giảm chuyển động": dòng biến mất tức thì, hộp thoại chỉ mờ dần.

## 5. Điều hướng

- **Vào từ:** `archive.md` (vuốt để xóa → nút "Xóa"), `capsule-detail.md` (nút "Xóa hộp").
- **Đi tới:** đóng về màn hình cũ, hoặc `archive.md` sau khi xóa từ Chi tiết.
- **Nút Quay lại:** như "Hủy".

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Mặc định | Như mục 1. |
| Đang xóa | Nút "Xóa" vô hiệu kèm vòng quay nhỏ, nút "Hủy" cũng vô hiệu cho đến khi xong (thao tác rất nhanh). |
| Lỗi | Hộp thoại đóng, thông báo ngắn "Không xóa được, hãy thử lại". |
| Trống / Đang tải | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Tiêu điểm trình đọc màn hình vào tiêu đề; đọc "Xóa hộp này? Thao tác không thể hoàn tác."
- Nút "Xóa": nhãn trợ năng "Xóa hộp, không thể hoàn tác"; kiểu nguy hiểm không chỉ dựa vào màu (chữ rõ nghĩa).
- Không để "Xóa" là nút mặc định có tiêu điểm đầu tiên.
- Nút cao tối thiểu 48 pt; xếp dọc khi chữ lớn. Sau khi xóa xong, tiêu điểm trình đọc màn hình về tiêu đề màn hình danh sách và đọc "Đã xóa hộp".
- Tương phản chữ 4,5:1.

## 8. Ghi chú cho bước Stitch (2.3)

Hộp thoại giữa màn hình trên nền danh sách Lưu trữ phủ mờ. "Xóa" là nút nguy hiểm; "Hủy" nút phụ. Cùng khung hộp thoại với hai hộp thoại xác nhận còn lại.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-X1 (đã chốt 2026-11-29):** Thông báo ngắn "Đã xóa hộp" và dòng phụ về ảnh là bổ sung của bước này (luồng F12 chưa nêu); không đổi luồng.
