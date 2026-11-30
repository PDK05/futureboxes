# Chọn loại hộp

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Thẻ chọn*: ô lớn chạm để chọn, loại đang chọn được làm nổi bật, ví dụ thẻ "Mục tiêu" có viền đậm và dấu tích.
> - *Nút bị vô hiệu*: nút hiện mờ và không phản hồi khi chạm, ví dụ "Tiếp tục" khi chưa chọn loại.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (hiện dạng phủ toàn màn hình từ dưới lên, có nút Đóng) |
| **Mục đích** | Bước đầu của luồng tạo hộp: chọn 1 trong 4 loại; loại quyết định hộp có câu hỏi tự đánh giá hay không và kiểu trả lời. |
| **Tính năng / AC** | F3: AC 3.1, 3.2, 3.3, 3.4, 3.5 |
| **Luồng liên quan** | `design/flows/F3-select-type.md`, `F4-create-capsule.md` (E10: đổi loại) |

## 1. Bố cục

```
+--------------------------------+
| [x]       Chọn loại hộp        |
|  Hộp này dành cho điều gì?     |
|                                |
| +----------------------------+ |
| | [icon] Cảm xúc          (o)| |
| | Ghi lại cảm xúc, suy nghĩ  | |
| | hiện tại                   | |
| | Tự đánh giá: Có / Không    | |
| +----------------------------+ |
| | [icon] Mục tiêu         (o)| |
| | ...                        | |
| | [icon] Kỷ niệm          (o)| |
| | [icon] Quyết định       (o)| |
| +----------------------------+ |
|                                |
|        [ Tiếp tục ]            |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút đóng (x) | Dấu x ở góc trên bên trái | Về màn hình Chính, không lưu gì. |
| 2 | Tiêu đề | "Chọn loại hộp"; dòng phụ "Hộp này dành cho điều gì?" | Tĩnh. |
| 3 | Thẻ "Cảm xúc" | Biểu tượng + "Cảm xúc" + "Ghi lại cảm xúc, suy nghĩ hiện tại" + dòng phụ "Tự đánh giá: Có / Không" | Chạm để chọn. |
| 4 | Thẻ "Mục tiêu" | Biểu tượng + "Mục tiêu" + "Đặt mục tiêu và theo dõi kết quả" + "Tự đánh giá: Có / Không" | Chạm để chọn. |
| 5 | Thẻ "Kỷ niệm" | Biểu tượng + "Kỷ niệm" + "Lưu giữ khoảnh khắc đáng nhớ" + "Không có câu hỏi tự đánh giá" | Chạm để chọn. |
| 6 | Thẻ "Quyết định" | Biểu tượng + "Quyết định" + "Ghi nhận quyết định quan trọng để đánh giá sau" + "Tự đánh giá: chấm điểm 1–5" | Chạm để chọn. |
| 7 | Dấu chọn | Vòng tròn rỗng; khi chọn thành dấu tích đầy | Chỉ một thẻ có dấu tích tại một thời điểm. |
| 8 | Nút "Tiếp tục" | "Tiếp tục" (dưới đáy, cố định) | Bị vô hiệu khi chưa chọn loại (AC 3.5); bật khi đã chọn. |

Mỗi thẻ có biểu tượng và nhận diện màu riêng; phân biệt được bằng hình, không chỉ bằng màu (AC 3.2). Không chọn sẵn loại nào (GĐ3.1 của luồng).

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm một thẻ chưa chọn | Thẻ đó được làm nổi bật, thẻ cũ (nếu có) bỏ nổi bật, nút "Tiếp tục" bật (AC 3.3). |
| Chạm lại thẻ đang chọn | Giữ nguyên lựa chọn (không bỏ chọn). |
| Chạm "Tiếp tục" khi chưa chọn | Nút bị vô hiệu, không phản hồi. |
| Chạm "Tiếp tục" khi đã chọn | Mở `create-capsule.md` kèm loại đã chọn (AC 3.4). Chỉ điều hướng một lần dù chạm nhanh (E3). |
| Chạm (x), bấm phím quay lại Android, vuốt xuống để đóng | Về màn hình Chính. |

## 4. Hoạt ảnh & phản hồi

- Màn hình hiện lên từ dưới 300 ms; các thẻ hiện lần lượt trễ 50 ms mỗi thẻ (mờ dần + trượt 12 pt).
- Chọn thẻ: thẻ phóng nhẹ lên 102% rồi về 100% (lò xo, 200 ms); dấu tích vẽ nét trong 150 ms; thẻ bỏ chọn trở về trạng thái thường 150 ms.
- Nút "Tiếp tục" từ vô hiệu sang bật: đổi độ đậm 150 ms.
- Phản hồi rung: một xung nhẹ (chọn) khi chọn thẻ.
- Bật "Giảm chuyển động": không phóng, không trượt; chỉ đổi viền/dấu tích tức thì.

## 5. Điều hướng

- **Vào từ:** `home.md` (nút nổi (+) hoặc nút "Tạo hộp" ở trạng thái trống); `archive.md` (nút "Tạo hộp thời gian" ở trạng thái trống); `create-capsule.md` (quay lại để đổi loại).
- **Đi tới:** `create-capsule.md`.
- **Nút Quay lại / Đóng:** về nơi đã mở (`home.md`; từ `archive.md` thì về `archive.md`). Khi vào từ `create-capsule.md` (quay lại để đổi loại), màn hình giữ loại đã chọn trước đó và dữ liệu biểu mẫu được giữ (luồng F4, E10).

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Chưa chọn | 4 thẻ thường, "Tiếp tục" bị vô hiệu. |
| Đã chọn | 1 thẻ nổi bật có dấu tích, "Tiếp tục" bật. |
| Đang tải / Lỗi / Trống | Không áp dụng (nội dung tĩnh). |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Nhóm 4 thẻ có vai trò nhóm lựa chọn đơn (radio): nhãn mỗi thẻ "Cảm xúc. Ghi lại cảm xúc, suy nghĩ hiện tại. Tự đánh giá: Có hoặc Không. Chưa chọn" / "Đã chọn".
- Nút "Tiếp tục" bị vô hiệu vẫn đọc được với trạng thái "không khả dụng"; có gợi ý "Hãy chọn một loại hộp" cho trình đọc màn hình.
- Thẻ cao tối thiểu 72 pt, toàn bộ thẻ là vùng chạm; nút (x) tối thiểu 44 x 44 pt.
- Cỡ chữ động: thẻ cao thêm để chứa mô tả 3–4 dòng; danh sách cuộn được, nút "Tiếp tục" cố định ở đáy trong vùng an toàn.
- Màn hình nhỏ (cao dưới 700 pt) hiển thị đủ nhờ cuộn.
- Không dựa vào màu để chỉ lựa chọn: có viền đậm và dấu tích. Tương phản viền thẻ chọn so với nền tối thiểu 3:1.

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc với 4 thẻ xếp dọc (tiêu chí 3.1: biểu tượng + mô tả). Làm 2 khung: (a) chưa chọn, "Tiếp tục" mờ; (b) đã chọn "Mục tiêu". Bốn loại phải có bảng nhận diện riêng (biểu tượng + màu), đây là nguồn cho màu loại trong skill `futureboxes-ui`. Gợi ý biểu tượng: Cảm xúc (khuôn mặt/trái tim), Mục tiêu (đích ngắm/lá cờ), Kỷ niệm (ảnh/ngôi sao), Quyết định (ngã rẽ/cán cân).

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-S1:** Dòng phụ "Hộp này dành cho điều gì?" và các dòng "Tự đánh giá: ..." là đề xuất; mô tả chính lấy từ bảng loại hộp của PRD (mục 1.3).
- **GĐ-S2:** Hiện dạng phủ toàn màn hình có nút (x) (đây là bước mở đầu một luồng, thoát được bất kỳ lúc nào) thay vì thanh tiêu đề có mũi tên quay lại.
