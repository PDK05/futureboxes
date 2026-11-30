# Chọn thời điểm mở

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Lựa chọn nhanh*: nút một chạm đặt sẵn khoảng thời gian, ví dụ "1 tuần" = hiện tại cộng 7 ngày.
> - *Bộ chọn ngày giờ của hệ điều hành*: bảng chọn ngày hoặc giờ có sẵn của iOS/Android, ví dụ bánh xe cuộn trên iOS, hộp thoại lịch trên Android.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Lớp phủ (tấm trượt đáy) trên màn hình Tạo hộp |
| **Mục đích** | Chọn thời điểm mở trong tương lai bằng lựa chọn nhanh hoặc ngày giờ tùy chỉnh; báo lỗi rõ khi ngoài khoảng cho phép. |
| **Tính năng / AC** | F4: AC 4.5, 4.6 |
| **Luồng liên quan** | `design/flows/F4-create-capsule.md` (sơ đồ "Chọn thời điểm mở", bảng quy tắc kiểm tra dữ liệu) |

## 1. Bố cục

```
+--------------------------------+
|  (biểu mẫu bị phủ mờ)          |
|================================|
|            -----               |
|  Thời điểm mở                  |
|                                |
|  [ 1 tuần ] [ 1 tháng ] [ 1 năm ]|
|  [ Tùy chỉnh ngày giờ        ]  |
|                                |
|  (khi chọn Tùy chỉnh:)         |
|  Ngày:  [ 01/12/2027  ]        |
|  Giờ:   [ 08:00       ]        |
|                                |
|  Mở vào 08:00 ngày 01/12/2027  |
|  (mở sau 365 ngày)             |
|  (dòng lỗi nếu không hợp lệ)   |
|                                |
|   [ Hủy ]        [ Xong ]      |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Tiêu đề | "Thời điểm mở" | Tĩnh. |
| 2 | Ba nút lựa chọn nhanh | "1 tuần", "1 tháng", "1 năm" (AC 4.6) | Chạm: đặt thời điểm = hiện tại + khoảng đã chọn, cộng theo lịch, giữ giờ phút hiện tại, làm tròn đến phút (GĐ4.5). Một lúc chỉ một nút được chọn. |
| 3 | Nút "Tùy chỉnh ngày giờ" | "Tùy chỉnh ngày giờ" | Hiện hai hàng "Ngày" và "Giờ". |
| 4 | Hàng "Ngày" | Ngày đang chọn, dạng "01/12/2027" | Chạm mở bộ chọn ngày của hệ điều hành; giới hạn trong khoảng cho phép. |
| 5 | Hàng "Giờ" | Giờ đang chọn, dạng 24 giờ "08:00" | Chạm mở bộ chọn giờ của hệ điều hành. |
| 6 | Dòng tóm tắt | "Mở vào [giờ] ngày [ngày]" + "(mở sau X ngày)" | Hiện khi đã có giá trị hợp lệ. Dưới 1 ngày: "(mở sau X giờ Y phút)". |
| 7 | Dòng lỗi | Xem mục 6 | Hiện khi giá trị không hợp lệ; nút "Xong" bị vô hiệu. |
| 8 | Nút "Hủy" | "Hủy" | Đóng tấm, giữ nguyên giá trị cũ của biểu mẫu. |
| 9 | Nút "Xong" | "Xong" | Gán giá trị vào biểu mẫu và đóng tấm. Bị vô hiệu khi chưa chọn hoặc không hợp lệ. |

Khoảng hợp lệ: từ hiện tại + 1 phút đến hiện tại + 10 năm (AC 4.5; cả hai biên hợp lệ). Bộ chọn ngày giờ chặn sẵn khoảng này để người dùng khó chọn sai.

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "1 tuần" / "1 tháng" / "1 năm" | Nút được chọn, dòng tóm tắt hiện ngay; "Xong" bật. Ví dụ chọn "1 tháng" ngày 31/1: rơi vào ngày cuối của tháng sau (28 hoặc 29/2). |
| Chạm "Tùy chỉnh ngày giờ" | Mở hai hàng Ngày/Giờ. Nếu trước đó đã chọn một lựa chọn nhanh, hai hàng lấy sẵn giá trị đó. Nếu chưa chọn: Ngày = mai, Giờ = giờ hiện tại làm tròn phút (đề xuất). |
| Chọn ngày hoặc giờ | Cập nhật dòng tóm tắt và kiểm tra khoảng hợp lệ ngay. |
| Chọn ngày hôm nay rồi giờ đã qua | Dòng lỗi "Thời điểm mở phải sau hiện tại ít nhất 1 phút". |
| Chạm "Xong" khi hợp lệ | Đóng tấm, giá trị hiện ở hàng "Thời điểm mở" của biểu mẫu. |
| Chạm "Hủy", chạm vùng mờ, kéo xuống, phím quay lại Android | Đóng tấm, không đổi gì. |

Nền tảng: iOS dùng bộ chọn ngày giờ dạng nhúng ngay trong tấm; Android mở lần lượt hộp thoại chọn ngày rồi chọn giờ (chuẩn nền tảng).

## 4. Hoạt ảnh & phản hồi

- Mở/đóng tấm: trượt từ đáy 250 ms / 200 ms.
- Chọn nút nhanh: nút đổi sang trạng thái chọn 150 ms; dòng tóm tắt mờ chéo 150 ms.
- Mở khối "Tùy chỉnh": mở rộng chiều cao 200 ms.
- Khi có lỗi: dòng lỗi hiện 150 ms; "Xong" chuyển sang vô hiệu.
- Phản hồi rung: một xung rất nhẹ mỗi lần chọn nút nhanh.
- Bật "Giảm chuyển động": mọi thay đổi tức thì.

## 5. Điều hướng

- **Vào từ:** `create-capsule.md` (chạm hàng "Thời điểm mở").
- **Đi tới:** đóng về `create-capsule.md`.
- **Nút Quay lại:** đóng tấm (như "Hủy").

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Chưa có giá trị | Không nút nào được chọn, không có dòng tóm tắt; "Xong" vô hiệu. |
| Đã có giá trị cũ khi mở lại | Giá trị cũ được đánh dấu: nút nhanh tương ứng nếu còn khớp đúng, ngược lại mở sẵn khối "Tùy chỉnh". |
| Hợp lệ | Dòng tóm tắt; "Xong" bật. |
| Lỗi: đúng hiện tại hoặc quá khứ hoặc dưới 1 phút | "Thời điểm mở phải sau hiện tại ít nhất 1 phút" |
| Lỗi: quá 10 năm | "Chọn thời điểm trong vòng 10 năm" |
| Chưa chọn mà chạm "Xong" | Không thể (nút vô hiệu); lỗi "Hãy chọn thời điểm mở" hiện ở biểu mẫu khi "Xem trước". |
| Đang tải / Trống | Không áp dụng. |

Kiểm tra lại lúc chạm "Xong": nếu trong lúc mở tấm thời điểm đã trôi qua mốc hợp lệ, hiện lỗi thay vì đóng.

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Nhóm 3 nút nhanh + "Tùy chỉnh": nhóm lựa chọn đơn, nhãn "1 tuần, mở vào 08:00 ngày 08/12/2026" (đọc cả kết quả cụ thể).
- Nút cao tối thiểu 44 pt, khoảng cách giữa các nút tối thiểu 8 pt; khi phóng chữ lớn, các nút xuống nhiều hàng.
- Lỗi báo qua vùng thông báo (`assertive`) và có biểu tượng + chữ, không chỉ màu.
- Bộ chọn ngày giờ của hệ điều hành đã hỗ trợ trình đọc màn hình; không tự vẽ bộ chọn riêng để giữ khả năng tiếp cận.
- Hiển thị giờ 24 giờ theo dạng "08:00"; múi giờ thiết bị.
- Tấm cao theo nội dung; khi phóng chữ lớn cho cuộn bên trong.

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình: (a) tấm với 3 nút nhanh, chưa chọn; (b) đã chọn "1 tháng" kèm dòng tóm tắt; (c) mở "Tùy chỉnh" với bộ chọn ngày/giờ; (d) trạng thái lỗi. Các nút nhanh dạng "chip" lớn dễ chạm bằng một tay (đặt ở nửa dưới màn hình).

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-T1 (đã chốt 2026-11-29):** "Xong" xác nhận cả lựa chọn nhanh (không đóng tấm ngay khi chọn nút nhanh), để người dùng xem dòng tóm tắt và đổi ý.
- **GĐ-T2:** Giá trị mặc định khi vào "Tùy chỉnh" lần đầu là ngày mai, giờ hiện tại (PRD/luồng nói "không có giá trị mặc định" cho biểu mẫu; đây chỉ là điểm khởi đầu của bộ chọn, không tự gán vào biểu mẫu).
- **GĐ-T3:** Nhãn "Hủy" và "Xong" là đề xuất.
