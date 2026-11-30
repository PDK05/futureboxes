# Khóa hộp (đang lưu và hoạt ảnh đóng hộp)

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Hoạt ảnh đóng hộp*: chuyển động nắp hộp đóng lại và ổ khóa khép, kéo dài 1–1,5 giây.
> - *Phản hồi rung (haptic)*: rung ngắn của điện thoại để xác nhận thao tác, ví dụ một nhịp rung chắc khi ổ khóa khép.
> - *Giảm chuyển động*: cài đặt trợ năng của điện thoại để hạn chế hoạt ảnh lớn.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình toàn màn hình, không có thanh tiêu đề (phủ lên ngăn xếp tạo hộp) |
| **Mục đích** | Hiện trạng thái đang lưu trong lúc ghi ảnh và cơ sở dữ liệu, xin quyền thông báo nếu cần, rồi phát hoạt ảnh hộp đóng lại và khóa; sau đó về Màn hình Chính. |
| **Tính năng / AC** | F5: AC 5.4, 5.5, 5.6 (đặt lịch); F7: AC 7.1, 7.2; F1: AC 1.1, 1.2; F4: AC 4.8 |
| **Luồng liên quan** | `design/flows/F5-lock-capsule.md` |

## 1. Bố cục

Đang lưu:

```
+--------------------------------+
|                                |
|                                |
|        [Hộp, nắp mở]           |
|                                |
|       Đang lưu hộp...          |
|                                |
+--------------------------------+
```

Hoạt ảnh đóng:

```
+--------------------------------+
|                                |
|     [Hộp, nắp đang đóng]      |
|        + ổ khóa khép           |
|                                |
|        Hộp đã được khóa        |
|     Mở vào 08:00 ngày          |
|        01/12/2027              |
|                                |
+--------------------------------+
```

Lỗi lưu: không có màn hình riêng; quay về `preview-capsule.md` kèm biểu ngữ lỗi.

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Hình hộp | Hộp thời gian lớn ở giữa, mang biểu tượng/màu của loại đã chọn | Mở nắp lúc đang lưu; đóng lại khi hoàn tất. |
| 2 | Dòng trạng thái lúc lưu | "Đang lưu hộp..." (kèm vòng quay nhỏ) | Cập nhật khi lưu xong thì chuyển sang hoạt ảnh. |
| 3 | Chữ xác nhận | "Hộp đã được khóa" + "Mở vào [giờ] ngày [ngày]" (đề xuất) | Hiện sau khi hộp đóng. |
| 4 | Lớp bắt chạm toàn màn hình | Không nhìn thấy | Chạm bất kỳ đâu trong lúc hoạt ảnh đóng thì bỏ qua và về Màn hình Chính (xem tương tác). Trong lúc đang lưu thì không bỏ qua được. |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Mở màn hình (sau khi chạm "Khóa" trong hộp thoại) | Bắt đầu lưu: nén ảnh, ghi cơ sở dữ liệu, rồi xử lý quyền và lịch thông báo. Người dùng không thao tác được trong lúc lưu. |
| Lưu xong, quyền ở trạng thái "chưa hỏi" | Hiện `notification-primer.md`, sau đó hộp thoại hệ điều hành, rồi phát hoạt ảnh đóng. |
| Lưu xong, đã có quyền hoặc đã từ chối từ trước | Phát hoạt ảnh đóng ngay. |
| Chạm bất kỳ đâu khi hoạt ảnh đóng đang chạy | Bỏ qua hoạt ảnh, về Màn hình Chính ngay. Dữ liệu đã lưu xong từ trước (E12). |
| Hoạt ảnh đóng kết thúc | Tự về `home.md`; hộp mới có đếm ngược; kèm biểu ngữ nếu chưa có quyền thông báo. |
| Phím quay lại Android lúc đang lưu | Bị chặn (đang ghi dữ liệu). |
| Phím quay lại Android lúc hoạt ảnh đóng | Như chạm: bỏ qua và về Màn hình Chính. |
| Lỗi lưu (hết bộ nhớ, ghi lỗi, ảnh hỏng) | Đóng màn hình, về `preview-capsule.md` kèm biểu ngữ lỗi (xem mục 6). Không có hoạt ảnh đóng. |

## 4. Hoạt ảnh & phản hồi

- **Đang lưu:** nắp hộp mở sẵn, ánh sáng nhẹ nhấp nhô; vòng quay nhỏ cạnh chữ. Thời gian tối thiểu hiện trạng thái này khoảng 400 ms (kể cả khi lưu rất nhanh) để tránh chớp giật.
- **Hoạt ảnh đóng:** tổng 1–1,5 giây (AC 5.4), Reanimated, chỉ chạy sau khi lưu thành công: (1) nắp hạ xuống 500 ms (đường cong tăng tốc cuối); (2) ổ khóa khép với hiệu ứng nảy lò xo nhỏ 300 ms; (3) chữ "Hộp đã được khóa" mờ dần vào 300 ms; (4) giữ 300 ms rồi chuyển về Màn hình Chính.
- **Phản hồi rung:** một nhịp rung chắc vào lúc nắp chạm đáy; một nhịp nhẹ khi ổ khóa khép (hai nhịp, cách nhau khoảng 300 ms).
- **Chuyển sang Màn hình Chính:** hộp thu nhỏ bay về vị trí thẻ mới (nếu bố cục cho phép), nếu không thì mờ chéo 250 ms.
- **Giảm chuyển động (E13 của F5):** thay bằng hiệu ứng ngắn: hộp mờ chéo từ mở sang đóng kèm biểu tượng ổ khóa hiện ra, tổng khoảng 600 ms, vẫn có chữ "Hộp đã được khóa"; không rung mạnh.
- Mục tiêu 60 FPS: chỉ dùng biến đổi và độ mờ; hình hộp là ảnh vector/ảnh đã tách lớp (nắp, thân, ổ khóa), không dùng đổ bóng nặng.

## 5. Điều hướng

- **Vào từ:** `dialog-confirm-lock.md` ("Khóa").
- **Đi tới:** `notification-primer.md` (nếu cần), `home.md` (thành công, thay thế toàn bộ ngăn xếp tạo hộp: nút quay lại ở Màn hình Chính thoát ứng dụng, không về Xem trước); `preview-capsule.md` (lỗi lưu); `create-capsule.md` (thời điểm mở hết hạn: xử lý ở hộp thoại, không qua màn hình này).
- **Nút Quay lại:** xem bảng tương tác.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang lưu | "Đang lưu hộp..." |
| Đã khóa | "Hộp đã được khóa" + "Mở vào [giờ] ngày [ngày]" |
| Lỗi không lưu được ảnh (E2, E15 của F5) | Về Xem trước, biểu ngữ: "Không lưu được ảnh, có thể bộ nhớ đầy. Thử lại hoặc bỏ bớt ảnh" |
| Lỗi ảnh gốc đã mất (E3 của F5) | Về biểu mẫu `create-capsule.md`, thông báo ngắn "Có ảnh không còn tồn tại, hãy bỏ ảnh đó" |
| Lỗi ghi dữ liệu (E4) | Về Xem trước, biểu ngữ: "Không lưu được hộp, hãy thử lại" |
| Đặt lịch thông báo lỗi (E9) | Không báo lỗi cho người dùng; hộp vẫn khóa thành công, hoạt ảnh vẫn chạy (F1 đặt lại sau). |
| Không có quyền thông báo (E7, E8) | Hoạt ảnh vẫn chạy; ở Màn hình Chính có biểu ngữ "Bật thông báo để biết khi hộp sẵn sàng" + "Mở Cài đặt". |
| Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Trạng thái đang lưu: thông báo cho trình đọc màn hình "Đang lưu hộp" (vùng thông báo `polite`); khi xong "Hộp đã được khóa. Mở vào 08:00 ngày 01/12/2027."
- Hoạt ảnh không mang thông tin riêng: mọi ý nghĩa nằm ở chữ; ai dùng trình đọc màn hình vẫn nắm được kết quả.
- Có thể bỏ qua hoạt ảnh bằng chạm; người dùng công tắc/điều khiển bằng bàn phím có nút ẩn "Bỏ qua" trong thứ tự tiêu điểm (nhãn trợ năng "Bỏ qua hoạt ảnh").
- Tương phản chữ trên nền hoạt ảnh 4,5:1.
- Màn hình chờ lâu (thiết bị chậm, nhiều ảnh): vẫn hiện "Đang lưu hộp..." và chặn thao tác; không có thanh phần trăm (khó ước lượng).
- Hộp ở giữa, chữ ở dưới; vùng an toàn được tôn trọng.

## 8. Ghi chú cho bước Stitch (2.3)

2–3 khung hình dọc: (a) hộp mở, "Đang lưu hộp..."; (b) hộp vừa đóng với ổ khóa + chữ "Hộp đã được khóa"; (c) lỗi (thể hiện ở Xem trước). Hộp lớn chiếm khoảng 40% chiều cao; mang màu loại. Cảm giác "niêm phong" trang trọng, yên tĩnh nhưng thỏa mãn. Cần tách lớp: nắp, thân, ổ khóa, tia sáng để làm hoạt ảnh.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-LA1 (đã chốt 2026-11-29):** Sau khi khóa, thay toàn bộ ngăn xếp tạo hộp bằng Màn hình Chính (không để Xem trước/biểu mẫu trong ngăn xếp), kể cả khi luồng bắt đầu từ Lưu trữ trống.
- **GĐ-LA2:** Chữ "Hộp đã được khóa" và "Đang lưu hộp..." là đề xuất.
- **GĐ-LA3:** Màn hình xin quyền thông báo (primer) hiện **sau** khi lưu xong và **trước** hoạt ảnh đóng (đúng thứ tự luồng F5).
