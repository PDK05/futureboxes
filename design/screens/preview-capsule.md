# Xem trước hộp

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Khối nhắc nhở (callout)*: khung nhỏ nổi bật chứa lời lưu ý, ví dụ "Sau khi khóa, bạn không thể xem, sửa hay xóa...".
> - *Khóa hộp*: hành động đóng hộp lại; từ đó không xem, sửa hay xóa được cho đến lúc mở.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (cuộn dọc) |
| **Mục đích** | Cho người dùng xem lại toàn bộ nội dung đúng như sẽ được lưu trước khi khóa. |
| **Tính năng / AC** | F4: AC 4.7, 4.8 (nút mở hộp thoại xác nhận) |
| **Luồng liên quan** | `design/flows/F4-create-capsule.md` (bước 6), `F5-lock-capsule.md` |

## 1. Bố cục

```
+--------------------------------+
| [<]        Xem trước           |
|--------------------------------|
|  [icon] Hộp Mục tiêu           |
|  Mở vào 08:00 ngày 01/12/2027  |
|  (mở sau 365 ngày)             |
|                                |
|  Nội dung                      |
|  Toàn bộ văn bản, giữ nguyên   |
|  xuống dòng ...                |
|                                |
|  Ảnh                           |
|  [img] [img] [img]             |
|                                |
|  Câu hỏi cho chính bạn         |
|  Bạn đã đạt được mục tiêu chưa?|
|  Trả lời khi mở: Có / Không    |
|                                |
|  +--------------------------+  |
|  | Sau khi khóa, bạn không   |  |
|  | thể xem, sửa hay xóa cho  |  |
|  | đến 08:00 ngày 01/12/2027 |  |
|  +--------------------------+  |
|--------------------------------|
|  [ Sửa ]        [ Khóa hộp ]   |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Thanh tiêu đề | "Xem trước" + nút quay lại | Quay lại = "Sửa". |
| 2 | Nhãn loại | Biểu tượng + "Hộp [Loại]" | Tĩnh. |
| 3 | Dòng thời điểm mở | "Mở vào [giờ] ngày [ngày]" + "(mở sau X ngày)" | Tĩnh. |
| 4 | Khối nội dung | Nhãn "Nội dung" + văn bản đầy đủ, giữ nguyên xuống dòng | Không cần chọn/sao chép chữ ở màn hình này. |
| 5 | Khối ảnh | Nhãn "Ảnh" + các ảnh thu nhỏ (chỉ khi có ảnh) | Chạm ảnh: mở `photo-viewer.md` (không có nút xóa trong trình xem). |
| 6 | Khối câu hỏi | Nhãn "Câu hỏi cho chính bạn" + câu hỏi + dòng kiểu trả lời: "Khi mở hộp: Có / Không" hoặc "Khi mở hộp: chấm điểm 1–5" (chỉ Cảm xúc, Mục tiêu, Quyết định) | Tĩnh. Kỷ niệm: không có khối này. |
| 7 | Khối nhắc nhở | "Sau khi khóa, bạn không thể xem, sửa hay xóa cho đến [giờ] ngày [ngày]" (luồng F4, bước 6) | Tĩnh, nổi bật, nằm ngay trên các nút. |
| 8 | Nút "Sửa" | "Sửa" (nút phụ) | Về `create-capsule.md` với dữ liệu nguyên vẹn. |
| 9 | Nút "Khóa hộp" | "Khóa hộp" (nút chính) | Mở `dialog-confirm-lock.md` (AC 4.8). |

Hình thức giữ nguyên bố cục các khối giống `open-capsule.md` để người dùng "thấy trước" cảm giác sau này, nhưng không có hoạt ảnh mở hộp.

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Sửa" hoặc nút quay lại hoặc phím quay lại Android | Về `create-capsule.md`; dữ liệu nguyên vẹn, không hộp thoại bỏ dữ liệu. |
| Chạm ảnh thu nhỏ | Mở `photo-viewer.md` tại ảnh đó. |
| Chạm "Khóa hộp" | Mở `dialog-confirm-lock.md`. |
| Cuộn | Cuộn nội dung; thanh nút ở đáy cố định. |
| Chạm nhanh nhiều lần "Khóa hộp" | Chỉ mở một hộp thoại. |

## 4. Hoạt ảnh & phản hồi

- Vào màn hình: chuyển trang chuẩn của nền tảng (trượt ngang), nội dung không có hoạt ảnh riêng.
- Khối nhắc nhở: không nhấp nháy; có thể có viền nổi bật tĩnh.
- Chạm "Khóa hộp": phản hồi nhấn (thu nhỏ 97%) và một xung rung vừa; hộp thoại hiện bằng hiệu ứng chuẩn.
- Bật "Giảm chuyển động": không thay đổi (đã tối giản).

## 5. Điều hướng

- **Vào từ:** `create-capsule.md` (sau khi kiểm tra hợp lệ).
- **Đi tới:** `create-capsule.md` (Sửa), `photo-viewer.md`, `dialog-confirm-lock.md`, rồi `lock-animation.md` sau khi xác nhận.
- **Nút Quay lại:** về `create-capsule.md`.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Bình thường | Như mục 1. |
| Không có ảnh | Ẩn khối "Ảnh". |
| Kỷ niệm | Ẩn khối câu hỏi. |
| Văn bản dài (2000 ký tự) | Cuộn được; các nút ở đáy vẫn cố định (E5 của F8 áp dụng tương tự). |
| Quay lại từ khóa hộp bị lỗi (lưu ảnh/ghi dữ liệu) | Giữ nguyên dữ liệu; hiện thông báo lỗi dạng biểu ngữ ở đầu: "Không lưu được ảnh, có thể bộ nhớ đầy. Thử lại hoặc bỏ bớt ảnh" hoặc "Không lưu được hộp, hãy thử lại"; nút "Khóa hộp" bật lại. |
| Đang tải / Trống | Không áp dụng (dữ liệu trong bộ nhớ). |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Thứ tự đọc: loại, thời điểm mở, nội dung, ảnh, câu hỏi, lời nhắc, nút "Sửa", nút "Khóa hộp".
- Khối nhắc nhở có vai trò cảnh báo, đọc đầy đủ ngày giờ.
- Nút "Khóa hộp": nhãn trợ năng "Khóa hộp. Sẽ hiện hộp thoại xác nhận"; cao tối thiểu 48 pt.
- Hai nút ở đáy xếp ngang khi đủ chỗ; khi phóng chữ lớn xếp dọc (Khóa hộp trên, Sửa dưới) để không cắt chữ.
- Nội dung nhiều dòng, nhiều ảnh: cuộn mượt; ảnh thu nhỏ tải từ tệp tạm đã chọn (chưa nén), có ảnh giữ chỗ trong lúc tải.
- Tương phản chữ 4,5:1; khối nhắc nhở không dùng màu làm kênh duy nhất (có biểu tượng cảnh báo/ổ khóa).

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc dài: một phiên bản đầy đủ (Mục tiêu, 3 ảnh, câu hỏi), một phiên bản Kỷ niệm không ảnh. Thanh nút đáy cố định, "Khóa hộp" là hành động chính nổi bật (đây là điểm không thể quay lại), "Sửa" là nút phụ nhẹ. Khối nhắc nhở phải đập vào mắt nhưng không hoảng sợ.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-P1:** Cho phép chạm ảnh để xem lớn ngay ở Xem trước (PRD AC 4.7 chỉ nói "xem lại toàn bộ nội dung"); là bổ sung nhỏ, không ảnh hưởng luồng.
- **GĐ-P2:** Hiển thị lỗi lưu (từ F5) bằng biểu ngữ ở đầu màn hình Xem trước.
