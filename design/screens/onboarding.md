# Giới thiệu ban đầu

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Chấm chỉ báo trang*: hàng chấm nhỏ cho biết đang ở trang thứ mấy, ví dụ 4 chấm, chấm thứ 2 sáng nghĩa là trang 2/4.
> - *Vuốt ngang*: kéo ngón tay sang trái/phải để chuyển trang.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (gồm 4 trang vuốt ngang) |
| **Mục đích** | Giới thiệu khái niệm hộp thời gian, 4 loại hộp, cách khóa và đếm ngược; cảnh báo dữ liệu chỉ lưu trên máy. |
| **Tính năng / AC** | F13: AC 13.1, 13.2, 13.3, 13.4 (AC 13.5 ngoài phạm vi v1) |
| **Luồng liên quan** | `design/flows/F13-onboarding.md`, `F1-app-launch.md` |

## 1. Bố cục

Mỗi trang cùng một khung:

```
+----------------------------+
|                    [Bỏ qua]|
|                            |
|     [Hình minh họa lớn]    |
|                            |
|       Tiêu đề trang        |
|   Đoạn mô tả 2-3 dòng      |
|                            |
|          o  *  o  o        |  <- chấm chỉ báo trang
|   [ Tiếp ]  (trang cuối:  |
|              [ Bắt đầu ])  |
+----------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút "Bỏ qua" | "Bỏ qua" (góc trên bên phải, có ở cả 4 trang) | Lưu cờ đã xem giới thiệu, vào màn hình Chính (AC 13.3). |
| 2 | Hình minh họa | Mỗi trang một hình lớn (xem bảng trang) | Chỉ trang trí; có nhãn trợ năng mô tả ngắn. |
| 3 | Tiêu đề + mô tả | Xem bảng trang | Nội dung tĩnh. |
| 4 | Chấm chỉ báo trang | 4 chấm, chấm hiện tại được làm nổi bật | Chạm chấm không chuyển trang (chỉ hiển thị). |
| 5 | Nút "Tiếp" | "Tiếp" (trang 1–3) | Sang trang kế tiếp. |
| 6 | Nút "Bắt đầu" | "Bắt đầu" (chỉ trang 4, thay cho "Tiếp") | Lưu cờ, vào màn hình Chính. |

### Nội dung 4 trang (đề xuất câu chữ)

| Trang | Tiêu đề | Mô tả | Hình minh họa (ý tưởng) |
|-------|---------|-------|--------------------------|
| 1 | Hộp thời gian là gì? | "Viết một lời nhắn cho chính bạn trong tương lai. Hộp được khóa lại và chỉ mở khi đến đúng ngày bạn chọn." | Một chiếc hộp đóng, có đồng hồ/lịch bên cạnh |
| 2 | Bốn loại hộp thời gian | "Cảm xúc, Mục tiêu, Kỷ niệm và Quyết định: mỗi loại có cách nhìn lại riêng khi bạn mở hộp." | 4 hộp nhỏ, mỗi hộp một biểu tượng loại |
| 3 | Khóa, đếm ngược và nhận thông báo | "Sau khi khóa, bạn không thể xem, sửa hay xóa. Khi đến giờ, ứng dụng sẽ báo để bạn mở hộp." | Hộp có ổ khóa, đếm ngược, chuông thông báo |
| 4 | Dữ liệu chỉ lưu trên máy | "Mọi hộp được lưu ngay trên điện thoại này và dùng được khi không có Internet. Nếu bạn gỡ ứng dụng, toàn bộ hộp thời gian sẽ mất." | Điện thoại có biểu tượng khiên/ổ khóa, không có mây |

Trang 4 là nơi cảnh báo mất dữ liệu (biện pháp giảm rủi ro, PRD 5.4); câu cảnh báo phải đọc được rõ, không đặt chữ nhỏ.

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Vuốt sang trái | Sang trang kế (nếu còn). Ở trang 4 không có trang kế: bật lại vị trí cũ (hiệu ứng nảy nhẹ). |
| Vuốt sang phải | Về trang trước (trang 1: không có gì). |
| Chạm "Tiếp" | Sang trang kế tiếp. |
| Chạm "Bắt đầu" | Lưu cờ, vào màn hình Chính. Nếu lưu cờ lỗi: vẫn vào màn hình Chính, không hiện lỗi (lần sau hiện lại giới thiệu, luồng E2). |
| Chạm "Bỏ qua" | Như "Bắt đầu". |
| Bấm phím quay lại Android | Trang 2–4: về trang trước. Trang 1: thoát ứng dụng. |

## 4. Hoạt ảnh & phản hồi

- Chuyển trang: trượt ngang theo ngón tay, kết thúc bằng hiệu ứng lò xo nhẹ, khoảng 300 ms; hình minh họa dịch chuyển với tốc độ chậm hơn chữ một chút (hiệu ứng thị sai) nếu hiệu năng cho phép.
- Chấm chỉ báo: chấm hiện tại giãn rộng, chuyển mượt 200 ms.
- Nút "Tiếp" đổi thành "Bắt đầu" ở trang 4: mờ chéo 150 ms.
- Bật "Giảm chuyển động": chỉ mờ dần giữa các trang, không thị sai, không nảy.
- Phản hồi rung: không dùng.

## 5. Điều hướng

- **Vào từ:** `launch.md` (lần đầu mở ứng dụng, cờ chưa bật). Không mở được lại sau khi đã xem (không có màn hình Cài đặt, GĐ13.1).
- **Đi tới:** `home.md` (thay thế, không để lại giới thiệu trong ngăn xếp: quay lại từ màn hình Chính thì thoát ứng dụng).
- **Nút Quay lại:** xem bảng tương tác.

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang tải | Không áp dụng (nội dung tĩnh, hình đóng gói sẵn trong ứng dụng). |
| Đang lưu cờ | Nút "Bắt đầu"/"Bỏ qua" vô hiệu rất ngắn; không hiện vòng quay vì thao tác tức thì. |
| Lỗi | Không hiện lỗi (E2): vẫn vào màn hình Chính. |
| Trống | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Mỗi trang là một vùng có nhãn "Trang 2 trên 4: Bốn loại hộp thời gian". Khi chuyển trang, trình đọc màn hình đọc lại tiêu đề trang mới.
- Vuốt ngang phải có phương án thay thế bằng nút "Tiếp" (người dùng trình đọc màn hình không cần vuốt ngang).
- Nút "Bỏ qua" và "Tiếp"/"Bắt đầu": vùng chạm tối thiểu 44 x 44 pt.
- Cỡ chữ động: mô tả có thể dài ra; khối nội dung cuộn dọc được ở trang nhỏ hoặc khi phóng chữ lớn, nút "Tiếp" luôn cố định ở đáy.
- Tương phản chữ 4,5:1; chấm chỉ báo ngoài màu còn khác kích thước để người mù màu phân biệt.
- Màn hình nhỏ (cao dưới 700 pt): hình minh họa co lại, không đẩy nút ra ngoài màn hình.

## 8. Ghi chú cho bước Stitch (2.3)

4 khung hình dọc cùng khung bố cục (hình minh họa chiếm khoảng 45–50% chiều cao, chữ ở dưới, chấm chỉ báo, nút). Tập trung vào hình ảnh, chữ ngắn (AC 13.2). Trang 2 nên cho thấy rõ 4 biểu tượng loại với 4 màu riêng để làm quen trước. Trang 4 giọng điệu nghiêm túc hơn nhưng không đáng sợ.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-O1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Số trang là 4 (PRD cho phép 3–4). Câu chữ và tiêu đề các trang là đề xuất.
- **GĐ-O2:** Không xin quyền thông báo ở giới thiệu (GĐ13.2 của luồng).
- **GĐ-O3:** Chạm chấm chỉ báo không chuyển trang (đơn giản, tránh lỗi chạm nhầm).
