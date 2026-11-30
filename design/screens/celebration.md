# Hiệu ứng chúc mừng / động viên / hoài niệm

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Pháo giấy (confetti)*: các mảnh giấy màu bay và rơi, thường dùng để chúc mừng.
> - *Hiệu ứng hạt*: nhiều chấm/mảnh nhỏ chuyển động cùng lúc, ví dụ ánh sáng lấp lánh.
> - *Giảm chuyển động*: cài đặt trợ năng; khi bật, thay hoạt ảnh lớn bằng hình tĩnh.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình toàn màn hình, không có thanh tiêu đề, tự kết thúc |
| **Mục đích** | Sau khi đã ghi nhận hộp `opened`, phát hiệu ứng 2–3 giây phù hợp câu trả lời (hoặc hoài niệm với Kỷ niệm), có thể bỏ qua, rồi mở màn hình Chi tiết. |
| **Tính năng / AC** | F10: AC 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7; F9: AC 9.6 |
| **Luồng liên quan** | `design/flows/F9-reflection-celebration.md` |

## 1. Bố cục

```
+--------------------------------+
|                                |
|   (hạt/pháo giấy trên nền)     |
|                                |
|        [Biểu tượng lớn]        |
|                                |
|    Tuyệt vời! Bạn đã làm       |
|    được.                       |
|                                |
|     Chạm để bỏ qua (chữ nhỏ)   |
+--------------------------------+
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Lớp hiệu ứng | Hạt/pháo giấy/ánh sáng theo biến thể (bảng dưới) | Phát 2–3 giây (AC 10.5). |
| 2 | Biểu tượng lớn | Theo biến thể | Hiện giữa màn hình, có hoạt ảnh vào. |
| 3 | Lời nhắn | Theo biến thể | Hiện giữa màn hình. |
| 4 | Gợi ý bỏ qua | "Chạm để bỏ qua" (chữ nhỏ, mờ dần sau khoảng 1 giây) | Chỉ gợi ý. |
| 5 | Lớp bắt chạm toàn màn hình | Không nhìn thấy | Chạm bất kỳ đâu: bỏ qua hiệu ứng, mở màn hình Chi tiết ngay (AC 10.6, E8). |

### Bốn biến thể

| Biến thể | Điều kiện | Hiệu ứng | Lời nhắn | Phản hồi rung |
|----------|-----------|----------|----------|----------------|
| Chúc mừng (AC 10.1) | "Có" hoặc điểm 4–5 | Pháo giấy bắn và rơi, lấp lánh quanh biểu tượng (ngôi sao/cúp) | "Tuyệt vời! Bạn đã làm được." | Nhịp rung "thành công" ở thời điểm pháo giấy bắn |
| Trung tính (AC 10.3) | Điểm 3 | Vài đốm sáng nhẹ trôi lên, biểu tượng cân bằng/bàn tay | "Mọi trải nghiệm đều đáng giá." | Một xung nhẹ |
| Động viên (AC 10.2) | "Không" hoặc điểm 1–2 | Ánh sáng dịu ấm lan ra từ dưới lên, cánh hoa/lá nhẹ rơi chậm, biểu tượng bàn tay ôm/trái tim | "Không sao cả, bạn đã dũng cảm nhìn lại." | Một xung rất nhẹ, không dùng rung "lỗi" |
| Hoài niệm (AC 10.4) | Kỷ niệm (không có câu hỏi) | Ánh sáng vàng ấm lan nhẹ, ảnh/hạt bụi sáng trôi chậm như đèn cũ | "Một kỷ niệm từ [ngày tạo]." (vd. "Một kỷ niệm từ 29/11/2026.") | Một xung nhẹ |

Ví dụ lời nhắn lấy từ luồng F9, bước 5; được dùng làm câu chữ chính thức của v1. Biến thể động viên tuyệt đối không có biểu tượng/cảm giác thất bại (không dùng dấu x, màu đỏ).

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm bất kỳ đâu | Bỏ qua hiệu ứng, mở `capsule-detail.md` của hộp vừa mở. |
| Phím quay lại Android | Như chạm bỏ qua (không quay lại màn hình tự đánh giá, vì hộp đã `opened`). |
| Không thao tác | Hiệu ứng chạy hết 2–3 giây rồi tự mở `capsule-detail.md`. |
| Có thông báo của hộp khác đến lúc đang xem (E11) | Biểu ngữ thông báo hệ điều hành hiện; nếu chạm thì điều hướng theo F7 (hộp hiện tại đã ghi nhận nên không mất gì). |
| Ứng dụng bị tắt giữa hiệu ứng (E5, E12) | Hộp đã `opened`; lần sau vào thẳng Màn hình Chính, không phát lại hiệu ứng. |

## 4. Hoạt ảnh & phản hồi

- **Thời lượng:** 2–3 giây cho mọi biến thể (đề xuất: chúc mừng 2,8 giây, trung tính 2,2 giây, động viên 2,6 giây, hoài niệm 2,8 giây). Gồm: vào 400 ms, giữ, ra 300 ms. Sau đó chuyển cảnh sang Chi tiết bằng mờ chéo 250 ms.
- **Chúc mừng:** bắn tối đa khoảng 40 mảnh pháo giấy từ giữa lên rồi rơi theo trọng lực, xoay ngẫu nhiên; chạy hoàn toàn bằng Reanimated (mỗi mảnh là một khung nhỏ có biến đổi), không dùng bản đồ ảnh nặng. Biểu tượng phóng bật từ 0 lên 100% có độ nảy.
- **Trung tính / động viên / hoài niệm:** tối đa khoảng 20 hạt, chuyển động chậm, độ mờ thay đổi; nền chuyển sắc nhẹ.
- **Phản hồi rung:** xem bảng biến thể.
- **Bật "Giảm chuyển động" (E9):** không có hạt/pháo giấy; chỉ biểu tượng tĩnh + lời nhắn, hiện khoảng 1,5 giây, vẫn chạm để bỏ qua.
- **Hiệu năng:** giữ 60 FPS; không dùng đổ bóng nặng hay mờ nền (blur) trên lớp hạt; ngừng ngay mọi hoạt ảnh khi bỏ qua. Tùy thiết bị yếu, giảm số hạt (ví dụ còn một nửa).
- Không có âm thanh ở v1 (đề xuất).

## 5. Điều hướng

- **Vào từ:** `reflection.md` (sau "Hoàn tất" thành công); `open-capsule.md` (Kỷ niệm: sau "Tiếp tục" ghi nhận thành công).
- **Đi tới:** `capsule-detail.md`. Ngăn xếp điều hướng được thay thành Chính → Lưu trữ → Chi tiết (GĐ11.3); Màn hình Chính và Lưu trữ được làm mới.
- **Nút Quay lại:** như chạm bỏ qua (không về màn hình tự đánh giá hay nội dung).

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Đang phát | Bốn biến thể như trên. |
| Giảm chuyển động | Biểu tượng tĩnh + lời nhắn. |
| Lỗi / Trống / Đang tải | Không áp dụng (đã ghi nhận trước khi vào màn hình; nếu ghi nhận lỗi thì không vào màn hình này, xem `reflection.md`). |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Khi vào màn hình, trình đọc màn hình đọc ngay lời nhắn (vùng thông báo `assertive`); thêm nút ẩn "Tiếp tục" trong thứ tự tiêu điểm để người không chạm được vẫn đi tiếp được.
- Lời nhắn là kênh thông tin chính; hạt/pháo giấy chỉ trang trí, ẩn khỏi trình đọc màn hình.
- Không nhấp nháy mạnh quá 3 lần mỗi giây; pháo giấy không sáng chói. Với biến thể động viên dùng ánh sáng dịu, không rung mạnh.
- Lời nhắn đủ lớn và tương phản 4,5:1 trên nền hiệu ứng (đặt trên mảng nền đặc/mờ nhẹ phía sau chữ nếu cần); chữ không bị che bởi hạt.
- Cỡ chữ động: lời nhắn xuống nhiều dòng, không cắt.
- Thời lượng 2–3 giây có thể ngắn với người đọc chậm: lời nhắn ngắn (dưới 60 ký tự); nếu người dùng bật trình đọc màn hình, kéo dài tối đa tới 4 giây hoặc chờ đọc xong (đề xuất).

## 8. Ghi chú cho bước Stitch (2.3)

4 khung hình dọc (mỗi biến thể một khung chính) minh họa khoảnh khắc đỉnh của hiệu ứng, kèm 1 khung mô tả "Giảm chuyển động" (tĩnh). Chúc mừng: rực rỡ, nhiều màu; trung tính: sạch, ít màu; động viên: ấm, dịu, không có màu cảnh báo; hoài niệm: tông ấm giống ảnh cũ. Dùng chung bố cục: biểu tượng lớn ở giữa, lời nhắn dưới, gợi ý nhỏ ở đáy.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-CE1:** Lời nhắn là các câu ví dụ trong luồng F9, dùng làm chính thức; "Một kỷ niệm từ [ngày tạo]" dùng ngày dạng "29/11/2026".
- **GĐ-CE2 (đã chốt 2026-11-29):** Không có âm thanh ở v1.
- **GĐ-CE3:** Thời lượng cụ thể từng biến thể là đề xuất, nằm trong khoảng 2–3 giây của AC 10.5.
