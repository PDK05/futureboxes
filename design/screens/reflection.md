# Tự đánh giá

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Câu hỏi tự đánh giá (reflection)*: câu hỏi người dùng tự đặt lúc tạo hộp và tự trả lời lúc mở, ví dụ "Bạn đã đạt được mục tiêu chưa?".
> - *Thang điểm 1–5*: 5 mức chạm để chọn (sao kèm số), 1 thấp nhất, 5 cao nhất.
> - *Ghi nhận mở hộp*: lưu câu trả lời và chuyển hộp sang `opened`, thực hiện khi chạm "Hoàn tất".

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (dành cho loại Cảm xúc, Mục tiêu, Quyết định; Kỷ niệm không có màn hình này) |
| **Mục đích** | Hiện câu hỏi đã đặt, cho người dùng trả lời bắt buộc, lưu câu trả lời và chuyển hộp sang `opened`. |
| **Tính năng / AC** | F9: AC 9.1, 9.2, 9.3, 9.4, 9.5, 9.6; F10: AC 10.7 (thời điểm ghi nhận) |
| **Luồng liên quan** | `design/flows/F9-reflection-celebration.md` |

## 1. Bố cục

Cảm xúc / Mục tiêu:

```
+--------------------------------+
| [<]                            |
|                                |
|   Câu hỏi bạn đã đặt           |
|                                |
|   Bạn đã đạt được mục tiêu     |
|   chưa?                        |
|                                |
|   +----------+  +----------+   |
|   |    Có    |  |  Không   |   |
|   +----------+  +----------+   |
|                                |
|         [ Hoàn tất ]           |
+--------------------------------+
```

Quyết định:

```
|   Quyết định này đúng đến      |
|   mức nào?                     |
|                                |
|   [*]   [*]   [*]   [*]   [*]  |
|    1     2     3     4     5   |
|  Thấp nhất            Cao nhất |
|         [ Hoàn tất ]           |
```

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút quay lại | Mũi tên "<" | Về `open-capsule.md` (nội dung); hộp vẫn `ready`, chưa lưu gì (E3). |
| 2 | Nhãn | "Câu hỏi bạn đã đặt" (đề xuất) | Tĩnh. |
| 3 | Câu hỏi | Nguyên văn câu hỏi người dùng nhập lúc tạo (AC 9.1). Dữ liệu rỗng/hỏng: "Kết quả có như bạn mong đợi không?" (E10) | Tĩnh, cỡ chữ lớn, cho nhiều dòng (tối đa 200 ký tự). |
| 4 | Hai nút "Có" / "Không" (Cảm xúc, Mục tiêu) | "Có", "Không" (AC 9.2) | Chọn một; chạm nút kia để đổi; không bỏ chọn được. Hai nút lớn bằng nhau, cạnh nhau. |
| 5 | Thang điểm (Quyết định) | 5 nút sao, mỗi nút kèm số 1–5; hai đầu có nhãn "Thấp nhất" và "Cao nhất" (AC 9.3) | Chạm để chọn một mức; chạm mức khác để đổi. Khi chọn mức n, các sao từ 1 đến n được tô đầy. |
| 6 | Nút "Hoàn tất" | "Hoàn tất" (cố định ở đáy) | Bị vô hiệu cho đến khi đã chọn (AC 9.4). Chạm: ghi nhận (lưu câu trả lời, `status = opened`, `opened_at`) rồi mở `celebration.md`. |

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Chạm "Có" / "Không" / một mức điểm | Mục được chọn nổi bật; "Hoàn tất" bật. Người dùng có thể đổi lựa chọn nhiều lần; chỉ lựa chọn cuối được lưu (E2). |
| Chạm "Hoàn tất" khi chưa chọn | Không có phản hồi (nút vô hiệu, E1). |
| Chạm "Hoàn tất" khi đã chọn | Nút vô hiệu ngay (E7), hiện vòng quay; ghi nhận trong một giao dịch. Thành công: mở `celebration.md` với biến thể theo câu trả lời. |
| Ghi nhận lỗi | Ở lại màn hình, giữ lựa chọn, hiện biểu ngữ lỗi "Không lưu được câu trả lời" + nút "Thử lại"; không phát hiệu ứng (E6). |
| Chạm nút quay lại hoặc phím quay lại Android | Về màn hình nội dung của hộp; hộp vẫn `ready`. |
| Ứng dụng bị tắt ở màn hình này | Hộp vẫn `ready`; lần sau mở lại từ đầu (E4). |

## 4. Hoạt ảnh & phản hồi

- Vào màn hình: trượt ngang chuẩn; câu hỏi mờ dần vào 250 ms, rồi các nút lựa chọn hiện lần lượt trễ 60 ms mỗi nút (mờ dần + trượt 8 pt).
- Chọn "Có"/"Không": nút phóng nhẹ lên 103% rồi về 100% (lò xo, 200 ms), nút còn lại mờ đi một chút; một xung rung nhẹ.
- Chọn điểm: các sao từ 1 đến n tô đầy lần lượt trễ 40 ms mỗi sao (tổng tối đa 200 ms), sao thứ n phóng nhẹ; một xung rung nhẹ, tăng nhẹ theo mức (đề xuất).
- "Hoàn tất" từ vô hiệu sang bật: đổi độ đậm 150 ms.
- Chạm "Hoàn tất": một xung rung vừa; nút đổi thành vòng quay.
- Bật "Giảm chuyển động": bỏ phóng và trượt, chỉ đổi trạng thái chọn tức thì.

## 5. Điều hướng

- **Vào từ:** `open-capsule.md` ("Tiếp tục", loại có câu hỏi).
- **Đi tới:** `celebration.md` (sau khi ghi nhận thành công), `open-capsule.md` (quay lại).
- **Nút Quay lại:** về `open-capsule.md` (màn hình nội dung, không phát lại hoạt ảnh mở). Sau khi đã ghi nhận thì không thể quay lại màn hình này (không có đường quay về).

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Chưa chọn | Câu hỏi, các lựa chọn ở trạng thái thường, "Hoàn tất" vô hiệu. |
| Đã chọn | Lựa chọn nổi bật, "Hoàn tất" bật. |
| Đang lưu | "Hoàn tất" vô hiệu + vòng quay; các lựa chọn vô hiệu. |
| Lỗi lưu | Biểu ngữ "Không lưu được câu trả lời" + "Thử lại"; giữ lựa chọn. |
| Câu hỏi rỗng/hỏng | Hiện câu mặc định "Kết quả có như bạn mong đợi không?". |
| Trống / Đang tải | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- Hai nút "Có"/"Không": nhóm lựa chọn đơn, nhãn "Có, chưa chọn"/"Có, đã chọn". Cao tối thiểu 56 pt, rộng đủ để chạm bằng một tay.
- Thang điểm: mỗi sao có nhãn "1 trên 5" ... "5 trên 5"; nhóm có nhãn "Chấm điểm từ 1 đến 5"; thao tác tăng/giảm bằng cử chỉ điều chỉnh của trình đọc màn hình (đề xuất). Mỗi nút tối thiểu 48 x 48 pt, khoảng cách đều; vì rộng ~360 pt nên 5 nút x 56 pt + khoảng cách vừa khít.
- Không chỉ dựa vào màu hay độ đầy của sao: số 1–5 luôn hiển thị.
- Câu hỏi có thể dài đến 200 ký tự: cho xuống nhiều dòng, cuộn được; nút "Hoàn tất" cố định ở đáy luôn thấy.
- Cỡ chữ động: câu hỏi phóng theo hệ thống; nút lựa chọn cao lên khi cần; hai nút "Có/Không" xếp dọc nếu chữ quá lớn.
- Lỗi lưu thông báo qua vùng thông báo `assertive`.
- Tương phản chữ và viền lựa chọn: 4,5:1 và 3:1.

## 8. Ghi chú cho bước Stitch (2.3)

Ba khung hình dọc: (a) Mục tiêu, chưa chọn; (b) Mục tiêu, đã chọn "Có"; (c) Quyết định đã chọn 4 sao. Câu hỏi là điểm nhấn chữ lớn ở giữa trên; các nút lựa chọn lớn dưới tầm ngón cái. Không dùng chữ hay màu thể hiện đúng/sai ở bước này (tránh gợi ý cho người dùng); "Có" và "Không" có trọng lượng thị giác ngang nhau. Cảm giác bình tĩnh, suy ngẫm.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-R1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Nhãn "Câu hỏi bạn đã đặt", "Thấp nhất", "Cao nhất" là đề xuất.
- **GĐ-R2 (đã chốt 2026-11-29):** Thang điểm dùng sao kèm số (PRD cho phép "sao hoặc số", AC 9.3).
- **GĐ-R3:** Quay lại từ màn hình này về nội dung hộp (không phát lại hoạt ảnh mở).
