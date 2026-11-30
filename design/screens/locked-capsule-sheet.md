# Tấm thông tin hộp đang khóa

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Tấm trượt đáy (bottom sheet)*: bảng nhỏ trượt từ đáy màn hình lên, phủ một phần màn hình bên dưới, vuốt xuống để đóng.
> - *Lớp phủ*: thành phần hiện chồng lên màn hình hiện tại, ví dụ hộp thoại và tấm trượt đáy.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (tấm trượt đáy) trên màn hình Chính |
| **Mục đích** | "Thông báo ngắn" của PRD khi chạm hộp `locked`: cho biết ngày giờ mở và đếm ngược, tuyệt đối không hiện nội dung. |
| **Tính năng / AC** | F2: AC 2.6; F5: AC 5.1, 5.2, 5.3; F6: AC 6.1, 6.2, 6.3; F8: AC 8.1 (chặn hộp `locked`) |
| **Luồng liên quan** | `design/flows/F2-home.md` (bước 4), `F6-capsule-timer.md`, `F7-notification-open.md` (nhánh `locked`), `F8-open-capsule.md` (E1) |

## 1. Bố cục

```
+--------------------------------+
|  (màn hình Chính bị phủ mờ)    |
|                                |
|================================|
|            -----               |  <- tay nắm kéo
|  [icon loại]  Hộp Mục tiêu     |
|                                |
|  Hộp này sẽ mở vào             |
|  08:00 ngày 01/12/2026         |
|                                |
|        3 ngày 5 giờ 30 phút    |  <- đếm ngược, chạy thật
|                                |
|            [ Đóng ]            |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Tay nắm kéo | Thanh ngắn ở đỉnh | Kéo xuống để đóng. |
| 2 | Tiêu đề loại | Biểu tượng loại + "Hộp [Loại]" (vd. "Hộp Mục tiêu") | Tĩnh. |
| 3 | Câu chính | "Hộp này sẽ mở vào [ngày giờ]" (AC 2.6). Ngày giờ viết dạng "08:00 ngày 01/12/2026", theo múi giờ thiết bị. | Tĩnh. |
| 4 | Đếm ngược | "3 ngày 5 giờ 30 phút" hoặc "5:30:45" theo AC 6.1/6.3 | Cập nhật theo nhịp của F6 (mỗi phút nếu còn từ 1 ngày trở lên, mỗi giây nếu dưới 1 ngày). |
| 5 | Nút "Đóng" | "Đóng" | Đóng tấm. |

Hoàn toàn không có: văn bản của hộp, ảnh, câu hỏi tự đánh giá, nút sửa, nút xóa (AC 5.1–5.3).

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Đóng", chạm vùng mờ bên ngoài, kéo tấm xuống, bấm phím quay lại Android | Đóng tấm, về màn hình Chính. |
| Đếm ngược về 0 khi tấm đang mở | Câu chính đổi thành "Hộp đã sẵn sàng để mở" và hiện thêm nút chính "Mở hộp" (thay cho "Đóng", "Đóng" thành nút phụ). Chạm "Mở hộp": đóng tấm, mở `open-capsule.md`. |
| Chạm "Mở hộp" khi tấm vừa chuyển trạng thái | Như trên; trạng thái được tính lại lúc chạm. |

## 4. Hoạt ảnh & phản hồi

- Mở: trượt từ đáy lên 250 ms (đường cong giảm tốc), vùng phủ mờ hiện dần đến độ mờ khoảng 40%. Đóng: ngược lại 200 ms.
- Phản hồi rung: một xung nhẹ khi tấm hiện (báo "chưa mở được"), không dùng rung mạnh để không gây cảm giác lỗi.
- Đếm ngược đổi số: chỉ thay chữ, không hoạt ảnh.
- Chuyển sang "sẵn sàng" khi đang mở: mờ chéo 250 ms + một xung rung nhẹ.
- Bật "Giảm chuyển động": hiện/ẩn bằng mờ dần, không trượt.

## 5. Điều hướng

- **Vào từ:** `home.md` (chạm thẻ `locked`); `home.md` khi từ thông báo mà hộp còn `locked` (tiêu đề đổi thành "Chưa đến giờ mở", mọi phần còn lại giữ nguyên).
- **Đi tới:** đóng về `home.md`; hoặc `open-capsule.md` khi đếm ngược về 0 và người dùng chạm "Mở hộp".
- **Nút Quay lại:** đóng tấm, về màn hình Chính.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Hộp `locked` | Như mục 1. |
| Từ thông báo mà hộp còn `locked` (E3 của F7) | Tiêu đề "Chưa đến giờ mở"; phần còn lại như trên. |
| Vừa đến giờ trong lúc đang mở | "Hộp đã sẵn sàng để mở" + nút "Mở hộp". |
| Hộp bị đổi trạng thái hoặc không còn (hiếm) | Đóng tấm, hiện thông báo ngắn "Không mở được hộp". |
| Đang tải / Lỗi / Trống | Không áp dụng (dữ liệu có sẵn từ thẻ). |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Khi tấm hiện, đưa tiêu điểm trình đọc màn hình vào tiêu đề tấm, đọc: "Hộp Mục tiêu. Hộp này sẽ mở vào 08:00 ngày 01/12/2026. Còn 3 ngày 5 giờ 30 phút."
- Đếm ngược theo giây không đọc liên tục: chỉ đọc khi người dùng di chuyển tiêu điểm tới (vùng thông báo tắt hoặc `off`).
- Nút "Đóng"/"Mở hộp": cao tối thiểu 48 pt, rộng toàn chiều ngang tấm trừ lề.
- Chuỗi dài nhất "3650 ngày 0 giờ 0 phút" ở cỡ chữ lớn (đếm ngược là chữ nổi bật trong tấm): cho phép 2 dòng, không cắt chữ.
- Tấm cao theo nội dung (không quá 60% chiều cao màn hình); khi phóng chữ lớn cho phép cuộn bên trong.
- Phải đóng được bằng thao tác không cần kéo (nút "Đóng", phím quay lại).
- Tương phản chữ 4,5:1; chữ "Hộp này sẽ mở vào..." không dùng màu nhạt hơn mức đó.

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc: màn hình Chính bị phủ mờ phía sau, tấm trượt đáy cao khoảng 1/3 màn hình. Điểm nhấn thị giác là đếm ngược lớn; biểu tượng loại ở trên cùng; một nút "Đóng". Thêm một khung hình biến thể "Hộp đã sẵn sàng để mở" với nút chính "Mở hộp". Cảm giác "chưa đến lúc, hãy chờ đợi" nhưng không tiêu cực.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-LS1 (đã chốt 2026-11-29):** Chọn tấm trượt đáy (không phải thông báo nhỏ tự tắt) vì cần hiện đếm ngược đang chạy và dễ đọc cho trình đọc màn hình; PRD chỉ yêu cầu "thông báo ngắn" và luồng F2 giao việc chọn hình thức cho bước này.
- **GĐ-LS2 (đã chốt 2026-11-29):** Biến thể "sẵn sàng khi đang mở" (nút "Mở hộp") là bổ sung của bước này, nhằm tránh người dùng phải đóng tấm rồi chạm lại thẻ.
