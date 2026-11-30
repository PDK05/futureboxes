# Mở hộp (hoạt ảnh mở và nội dung)

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Ghi nhận mở hộp*: lúc ứng dụng chuyển hộp sang `opened`; ở màn hình này **chưa** ghi nhận (trừ Kỷ niệm khi chạm "Tiếp tục").
> - *Liên kết sâu (deep link)*: mở ứng dụng thẳng tới màn hình này khi chạm thông báo.
> - *Ảnh thu nhỏ*: bản ảnh nhỏ để xem nhanh, chạm để xem bản lớn.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (hai giai đoạn: hoạt ảnh mở, rồi nội dung cuộn dọc) |
| **Mục đích** | Mở hộp `ready` bằng hoạt ảnh nắp hộp bật mở rồi cho đọc toàn bộ văn bản và ảnh; "Tiếp tục" sang tự đánh giá (hoặc hiệu ứng hoài niệm với Kỷ niệm). |
| **Tính năng / AC** | F8: AC 8.1, 8.2, 8.3, 8.4, 8.5, 8.6; F5: AC 5.1 (chặn `locked`); F7: AC 7.5 (đích khi chạm thông báo) |
| **Luồng liên quan** | `design/flows/F8-open-capsule.md`, `F7-notification-open.md`, `F9-reflection-celebration.md` (nhánh Kỷ niệm) |

## 1. Bố cục

Giai đoạn 1: hoạt ảnh.

```
+--------------------------------+
|                                |
|        [Hộp, nắp bật mở]       |
|        ánh sáng tỏa ra         |
|                                |
|   Chạm để bỏ qua (chữ nhỏ)     |
+--------------------------------+
```

Giai đoạn 2: nội dung.

```
+--------------------------------+
| [<]                            |
|  [icon] Hộp Mục tiêu           |
|  Tạo ngày 29/11/2026           |
|  Đã chờ 365 ngày               |
|--------------------------------|
|  Nội dung đầy đủ, giữ nguyên   |
|  xuống dòng ...                |
|                                |
|  [img]  [img]  [img]           |
|                                |
|--------------------------------|
|          [ Tiếp tục ]          |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Hình hộp mở | Hộp mang biểu tượng/màu của loại, nắp bật mở, ánh sáng tỏa | Hoạt ảnh 1–2 giây; chạm bỏ qua. |
| 2 | Gợi ý bỏ qua | "Chạm để bỏ qua" (chữ nhỏ, mờ dần sau 1 giây) | Chỉ trong giai đoạn 1. |
| 3 | Nút quay lại | Mũi tên "<" | Về Màn hình Chính, hộp vẫn `ready` (không ghi gì). |
| 4 | Đầu nội dung | Biểu tượng loại + "Hộp [Loại]"; "Tạo ngày [ngày tạo]" (AC 8.5); dòng "Đã chờ X ngày" (tùy chọn; nếu dưới 1 ngày: "Đã chờ chưa đầy 1 ngày") | Tĩnh. |
| 5 | Văn bản | Toàn bộ nội dung, giữ nguyên xuống dòng (AC 8.3) | Cuộn dọc. Chọn/sao chép chữ: có (đề xuất). |
| 6 | Ảnh thu nhỏ | Từ 1 đến 3 ảnh; không có ảnh thì ẩn khối (AC 8.4) | Chạm mở `photo-viewer.md` tại ảnh đó. |
| 7 | Nút "Tiếp tục" | "Tiếp tục" (cố định ở đáy) | Cảm xúc/Mục tiêu/Quyết định: mở `reflection.md`. Kỷ niệm: ghi nhận `opened` rồi mở `celebration.md` (biến thể hoài niệm). |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm bất kỳ đâu khi hoạt ảnh chạy | Bỏ qua hoạt ảnh, hiện ngay nội dung. Lần chạm này không kích hoạt thành phần bên dưới (E7). |
| Chạm ảnh thu nhỏ | Mở `photo-viewer.md`. |
| Chạm "Tiếp tục" (loại có câu hỏi) | Mở `reflection.md`. Chưa ghi gì. |
| Chạm "Tiếp tục" (Kỷ niệm) | Ghi nhận `opened` (`opened_at`, không có câu trả lời); thành công thì mở `celebration.md`; lỗi thì ở lại, nút "Tiếp tục" bật lại và hiện thông báo ngắn "Không lưu được, hãy thử lại" kèm nút "Thử lại". |
| Chạm nhanh nhiều lần "Tiếp tục" | Chỉ xử lý một lần (vô hiệu ngay sau lần chạm đầu). |
| Quay lại (nút, vuốt cạnh trái, phím Android) | Về `home.md`; hộp vẫn `ready`. Lần sau mở lại từ đầu có hoạt ảnh (E6). |
| Vào màn hình khi hộp không còn `ready` | `locked`: về Màn hình Chính + `locked-capsule-sheet.md` (E1); `opened`: mở `capsule-detail.md` (E2); không tồn tại/lỗi đọc: về Màn hình Chính, thông báo ngắn "Không mở được hộp" (E3). |

## 4. Hoạt ảnh & phản hồi

- **Hoạt ảnh mở (AC 8.2):** 1–2 giây, Reanimated: (1) hộp rung nhẹ, tích tụ 300 ms; (2) nắp bật mở lên và xoay ra sau 500 ms (lò xo); (3) ánh sáng tỏa ra từ trong hộp 400 ms, kèm vài hạt sáng bay lên; (4) hộp thu nhỏ/mờ dần 300 ms và nội dung trượt lên từ dưới (giai đoạn 2). Tổng khoảng 1,5 giây.
- Chạm bỏ qua: nhảy thẳng đến cuối bước (4) trong 200 ms.
- **Phản hồi rung:** một nhịp vừa khi nắp bật mở.
- **Nội dung hiện:** đầu nội dung, văn bản, ảnh hiện lần lượt trễ 80 ms mỗi khối (mờ dần + trượt 8 pt).
- **Bật "Giảm chuyển động" (F8, bước 2):** bỏ hoạt ảnh nắp/hạt; hộp mờ dần sang nội dung trong khoảng 300 ms.
- Ảnh trong hoạt ảnh: không tải ảnh trong lúc đang phát hoạt ảnh để giữ 60 FPS; tải sau, hiện ảnh giữ chỗ.

## 5. Điều hướng

- **Vào từ:** `home.md` (chạm thẻ `ready`; Màn hình Chính nằm dưới trong ngăn xếp); thông báo F7 (hộp `ready`), Màn hình Chính nằm dưới; `locked-capsule-sheet.md` (nút "Mở hộp").
- **Đi tới:** `reflection.md`, `celebration.md` (Kỷ niệm), `photo-viewer.md`, `home.md` (quay lại), `capsule-detail.md` (nếu hộp đã `opened`).
- **Nút Quay lại:** về `home.md`. Mỗi hộp chỉ có một màn hình Mở hộp trong ngăn xếp (E8).

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang đọc dữ liệu hộp | Màn hình tối giản với vòng quay nhỏ trước khi chạy hoạt ảnh (thường dưới 100 ms, không nên thấy). |
| Hoạt ảnh | Giai đoạn 1. |
| Nội dung | Giai đoạn 2. |
| Không có ảnh | Ẩn khối ảnh. |
| Văn bản dài 2000 ký tự | Cuộn dọc; nút "Tiếp tục" cố định ở đáy luôn thấy (E5). |
| Ảnh bị mất hoặc hỏng (E4) | Ô ảnh hiện giữ chỗ "Không tải được ảnh"; phần còn lại bình thường. |
| Đang ghi nhận (Kỷ niệm) | Nút "Tiếp tục" vô hiệu kèm vòng quay. |
| Lỗi ghi nhận (Kỷ niệm) | Thông báo ngắn "Không lưu được, hãy thử lại" + "Thử lại". |
| Lỗi đọc dữ liệu | Về Màn hình Chính, thông báo ngắn "Không mở được hộp". |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Giai đoạn 1: thông báo cho trình đọc màn hình "Đang mở hộp" và hiển thị nút ẩn "Bỏ qua hoạt ảnh" trong thứ tự tiêu điểm; không bắt buộc chạm để tiếp tục (hoạt ảnh tự kết thúc).
- Giai đoạn 2: tiêu điểm đầu tiên ở đầu nội dung. Thứ tự đọc: loại, ngày tạo, "Đã chờ", văn bản, ảnh, "Tiếp tục".
- Ảnh: nhãn "Ảnh 1 trên 3, chạm để xem lớn". Ảnh lỗi: "Không tải được ảnh".
- Nút "Tiếp tục" cao tối thiểu 48 pt, nằm trong vùng an toàn; dành khoảng đệm cuối nội dung bằng chiều cao nút để không che dòng cuối.
- Cỡ chữ động: văn bản phóng theo hệ thống, cuộn dọc; không giới hạn phóng.
- Tương phản chữ nội dung 4,5:1 (nền đơn giản, không đặt chữ lên ảnh).
- Hoạt ảnh mở có đoạn sáng lóe: không nhấp nháy quá 3 lần mỗi giây (tránh gây khó chịu/động kinh quang nhạy).

## 8. Ghi chú cho bước Stitch (2.3)

Hai nhóm khung hình: (a) hoạt ảnh: 2–3 khung chính (hộp rung; nắp bật mở với ánh sáng; hộp thu nhỏ) để làm tài liệu cho hoạt ảnh; (b) nội dung: một hộp Mục tiêu nhiều ảnh, một hộp Kỷ niệm không ảnh (cùng bố cục nhưng nút "Tiếp tục" dẫn thẳng sang hiệu ứng), một khung có ảnh bị lỗi. Khoảnh khắc "mở hộp" nên đem lại cảm giác bất ngờ, ấm áp, hơi trang trọng.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-OC1:** Dòng "Đã chờ X ngày" lấy "tùy chọn" của luồng F8 thành có; có thể bỏ nếu thiếu chỗ.
- **GĐ-OC2:** Câu "Không lưu được, hãy thử lại" ở nhánh Kỷ niệm là đề xuất (luồng F9 chỉ nói "Thông báo lỗi, nút Thử lại").
- **GĐ-OC3:** Cho phép chọn/sao chép chữ để người dùng trích lại lời nhắn; không ảnh hưởng PRD.
