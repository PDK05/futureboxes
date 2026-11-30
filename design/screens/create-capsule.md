# Tạo hộp (biểu mẫu nhập nội dung)

> **Thuật ngữ trong màn hình này** (bảng đầy đủ: [README](README.md#thuật-ngữ)):
> - *Bộ đếm ký tự*: số đã nhập trên giới hạn, ví dụ "120/2000".
> - *Giữ chỗ (placeholder)*: chữ mờ trong ô trống, biến mất khi gõ, ví dụ "Viết cho chính bạn trong tương lai...".
> - *Vùng chạm mở rộng*: vùng chạm lớn hơn hình vẽ, ví dụ dấu x trên ảnh nhỏ 20 pt nhưng chạm được trong vùng 44 pt.
> - *Bàn phím che ô nhập*: bàn phím ảo chiếm nửa dưới màn hình, che mất ô đang gõ nếu không cuộn.

| Mục | Nội dung |
|-----|----------|
| **Loại** | Màn hình (biểu mẫu cuộn dọc) |
| **Mục đích** | Nhập văn bản, chọn tối đa 3 ảnh, nhập câu hỏi tự đánh giá (trừ Kỷ niệm), chọn thời điểm mở. |
| **Tính năng / AC** | F4: AC 4.1, 4.2, 4.3, 4.4, 4.5 (chọn), 4.6 (chọn), 4.9 |
| **Luồng liên quan** | `design/flows/F4-create-capsule.md` (gồm các sơ đồ Nhập văn bản, Chọn ảnh, Chọn thời điểm mở), `F3-select-type.md` |

## 1. Bố cục

Loại Mục tiêu (có câu hỏi tự đánh giá):

```
+--------------------------------+
| [<]   Tạo hộp Mục tiêu         |
|       [icon] Mục tiêu  (Đổi)   |
|--------------------------------|
| Nội dung *                     |
| +----------------------------+ |
| | Viết cho chính bạn trong   | |
| | tương lai...               | |
| |                            | |
| +----------------------------+ |
|                      0/2000    |
|                                |
| Ảnh (không bắt buộc)    0/3    |
| [ + Thêm ảnh ] [img x] [img x] |
|                                |
| Câu hỏi cho chính bạn *        |
| Khi mở hộp, bạn sẽ trả lời     |
| Có hoặc Không.                 |
| +----------------------------+ |
| | Bạn đã đạt được mục tiêu   | |
| | chưa?                      | |
| +----------------------------+ |
|                      0/200     |
|                                |
| Thời điểm mở *                 |
| [ Chưa chọn              > ]   |
|--------------------------------|
|        [ Xem trước ]           |
+--------------------------------+
```

Loại Kỷ niệm: ẩn toàn bộ phần "Câu hỏi cho chính bạn".

## 2. Thành phần

| # | Thành phần | Nội dung hiển thị | Hành vi |
|---|-----------|-------------------|---------|
| 1 | Nút quay lại | Mũi tên "<" | Xem bảng tương tác (có hộp thoại nếu đã nhập). |
| 2 | Tiêu đề | "Tạo hộp [Loại]" (vd. "Tạo hộp Mục tiêu") | Tĩnh. |
| 3 | Nhãn loại + "Đổi" | Biểu tượng + tên loại + nút chữ "Đổi" | "Đổi" quay lại `select-type.md` (giữ dữ liệu, luồng F4 E10). |
| 4 | Ô "Nội dung" | Nhãn "Nội dung" (bắt buộc, đánh dấu *); giữ chỗ "Viết cho chính bạn trong tương lai..." | Nhiều dòng, cao tăng dần theo nội dung (tối thiểu 5 dòng). Tối đa 2000 ký tự (AC 4.1). |
| 5 | Bộ đếm "X/2000" | "0/2000" ... "2000/2000" | Cập nhật khi gõ. Từ 1900 ký tự: đổi sang kiểu cảnh báo; đạt 2000: kiểu lỗi nhẹ. |
| 6 | Khu "Ảnh" | Nhãn "Ảnh (không bắt buộc)" + bộ đếm "0/3" | Tối đa 3 ảnh (AC 4.2). |
| 7 | Nút "Thêm ảnh" | "+ Thêm ảnh" | Mở bộ chọn ảnh của hệ điều hành; bị vô hiệu khi đã đủ 3 ảnh, kèm chữ "Tối đa 3 ảnh". |
| 8 | Ảnh thu nhỏ | Ảnh vuông, dấu x ở góc | Chạm ảnh: xem lớn (`photo-viewer.md`). Chạm dấu x: bỏ ảnh (AC 4.3). |
| 9 | Ô "Câu hỏi cho chính bạn" | Nhãn "Câu hỏi cho chính bạn" (bắt buộc), dòng hướng dẫn theo loại, ô nhập, bộ đếm "0/200" | Chỉ hiện với Cảm xúc, Mục tiêu, Quyết định (AC 4.4). Tối đa 200 ký tự. |
| 10 | Dòng hướng dẫn theo loại | Cảm xúc và Mục tiêu: "Khi mở hộp, bạn sẽ trả lời Có hoặc Không." Quyết định: "Khi mở hộp, bạn sẽ chấm điểm từ 1 đến 5." | Tĩnh. |
| 11 | Gợi ý câu hỏi (giữ chỗ) | Cảm xúc: "Bạn có cảm thấy tốt hơn không?" (đề xuất); Mục tiêu: "Bạn đã đạt được mục tiêu chưa?"; Quyết định: "Quyết định này đúng đến mức nào?" | Chữ mờ, không tự điền vào ô. |
| 12 | Hàng "Thời điểm mở" | Nhãn "Thời điểm mở" (bắt buộc); giá trị "Chưa chọn", sau khi chọn: "08:00 ngày 01/12/2027 (mở sau 365 ngày)" | Chạm: mở `unlock-time-picker.md`. |
| 13 | Thông báo lỗi từng trường | Dưới trường lỗi, chữ lỗi + biểu tượng cảnh báo | Xem mục 6. |
| 14 | Nút "Xem trước" | "Xem trước" (cố định ở đáy) | Kiểm tra toàn bộ biểu mẫu; hợp lệ thì mở `preview-capsule.md`, không hợp lệ thì hiện lỗi từng trường và cuộn tới lỗi đầu tiên. |

"Mở sau X ngày": nếu từ 1 ngày trở lên "mở sau X ngày"; nếu dưới 1 ngày "mở sau X giờ Y phút" (đề xuất, luồng F4 chỉ nói "mở sau X ngày").

## 3. Tương tác

| Thao tác | Kết quả |
|----------|---------|
| Gõ trong "Nội dung" | Cập nhật bộ đếm. Tại 2000 ký tự: chặn ký tự mới, bộ đếm đổi sang kiểu cảnh báo (AC 4.1). |
| Dán văn bản làm vượt 2000 | Cắt còn 2000 và hiện thông báo ngắn "Đã cắt bớt phần vượt quá 2000 ký tự". |
| Gõ/dán trong "Câu hỏi" vượt 200 | Gõ: chặn ký tự mới. Dán: cắt còn 200, thông báo ngắn "Đã cắt bớt phần vượt quá 200 ký tự" (AC 4.4). |
| Chạm "Thêm ảnh" lần đầu (chưa có quyền) | Hệ điều hành hiện hộp thoại xin quyền thư viện ảnh (nếu cần). Cho phép: mở bộ chọn ảnh, giới hạn số ảnh được chọn bằng 3 trừ số ảnh đã có. Từ chối: khối cảnh báo dưới khu ảnh (mục 6), biểu mẫu vẫn dùng được. |
| Chọn ảnh xong | Ảnh thu nhỏ hiện dần vào danh sách. Có ảnh lỗi: vẫn thêm các ảnh hợp lệ, hiện thông báo ngắn "Không thêm được một số ảnh" (đề xuất câu chữ; luồng F4 E6). |
| Chạm dấu x trên ảnh | Ảnh bị bỏ khỏi danh sách (AC 4.3), nút "Thêm ảnh" bật lại nếu trước đó vô hiệu. |
| Chạm hàng "Thời điểm mở" | Mở `unlock-time-picker.md`. |
| Chạm "Đổi" | Về `select-type.md` giữ dữ liệu; đổi sang Kỷ niệm: ẩn câu hỏi (giữ tạm trong bộ nhớ); từ Kỷ niệm sang loại khác: câu hỏi trở thành bắt buộc. |
| Chạm "Xem trước" | Kiểm tra; hợp lệ thì sang `preview-capsule.md`. |
| Chạm nút quay lại, vuốt cạnh trái (iOS), phím quay lại Android | Biểu mẫu chưa có dữ liệu: về `select-type.md`. Đã có dữ liệu: hiện `dialog-discard-draft.md` (AC 4.9). |
| Chạm ra ngoài ô nhập, kéo cuộn | Thu bàn phím. |

Đặt biểu mẫu thành "đã có dữ liệu" khi có ít nhất: văn bản không rỗng, hoặc 1 ảnh, hoặc câu hỏi không rỗng, hoặc đã chọn thời điểm mở. Loại hộp không tính.

## 4. Hoạt ảnh & phản hồi

- Hiện lỗi từng trường: dòng lỗi mở ra 150 ms, ô nhập rung ngang nhẹ một lần (khoảng 250 ms); cuộn mượt 300 ms tới lỗi đầu tiên.
- Thêm ảnh: ảnh nhỏ phóng từ 80% lên 100% và mờ vào 200 ms; bỏ ảnh: thu nhỏ và mờ 150 ms, các ảnh còn lại trượt về vị trí.
- Bộ đếm đổi sang kiểu cảnh báo: đổi màu/đậm 150 ms.
- Chọn thời điểm xong: giá trị mới ở hàng "Thời điểm mở" mờ chéo 150 ms.
- Phản hồi rung: một xung nhẹ khi nhập đạt giới hạn ký tự; một xung báo lỗi khi "Xem trước" không hợp lệ.
- Bật "Giảm chuyển động": bỏ rung ngang, phóng; chỉ đổi tức thì.

## 5. Điều hướng

- **Vào từ:** `select-type.md` (Tiếp tục); `preview-capsule.md` (nút "Sửa" hoặc quay lại).
- **Đi tới:** `select-type.md` (quay lại/Đổi), `unlock-time-picker.md`, `photo-viewer.md`, `preview-capsule.md`, `dialog-discard-draft.md`.
- **Nút Quay lại:** `select-type.md`; nếu đã có dữ liệu thì hỏi trước. Xác nhận "Bỏ": về `home.md` (huỷ cả luồng, xóa dữ liệu đang soạn; không quay về chọn loại). Giữ ở lại: "Ở lại".

## 6. Trạng thái

| Trạng thái | Hiển thị |
|-----------|----------|
| Mới vào (trống) | Mọi ô trống, giữ chỗ hiện, "Thời điểm mở: Chưa chọn", bộ đếm "0/2000", "0/200", "0/3"; nút "Xem trước" luôn bật (kiểm tra khi chạm). |
| Đang nhập | Bộ đếm cập nhật; ô có tiêu điểm có viền nổi bật. |
| Lỗi "Nội dung" rỗng | "Hãy viết gì đó cho tương lai" |
| Lỗi "Nội dung" quá dài | "Tối đa 2000 ký tự" |
| Lỗi ảnh | "Tối đa 3 ảnh" (khi cố thêm quá 3); "Không thêm được một số ảnh" khi có ảnh lỗi |
| Lỗi "Câu hỏi" rỗng | "Hãy đặt một câu hỏi cho bản thân trong tương lai" |
| Lỗi "Câu hỏi" quá dài | "Tối đa 200 ký tự" |
| Lỗi "Thời điểm mở" chưa chọn | "Hãy chọn thời điểm mở" |
| Lỗi "Thời điểm mở" quá gần/quá khứ | "Thời điểm mở phải sau hiện tại ít nhất 1 phút" |
| Lỗi "Thời điểm mở" quá xa | "Chọn thời điểm trong vòng 10 năm" |
| Quay lại từ F5 do thời điểm hết hạn (E1 của F5) | Lỗi "Thời điểm mở phải sau hiện tại ít nhất 1 phút" tại trường "Thời điểm mở", cuộn tới đó. |
| Quay lại từ F5 do ảnh gốc mất (E3 của F5) | Thông báo ngắn "Có ảnh không còn tồn tại, hãy bỏ ảnh đó" và đánh dấu ảnh lỗi bằng khung cảnh báo (đề xuất câu chữ). |
| Từ chối quyền ảnh | Khối dưới khu ảnh: "Cần quyền truy cập ảnh để thêm ảnh" + nút "Mở Cài đặt". Hộp vẫn tạo được không có ảnh. |
| Đang tải / Trống kiểu danh sách | Không áp dụng. |

## 7. Khả năng tiếp cận & lưu ý hiển thị

- **Bàn phím che ô nhập:** biểu mẫu luôn cuộn để ô đang gõ nằm trên bàn phím (cả Android và iOS); nút "Xem trước" cố định ở đáy phải nằm trên bàn phím hoặc ẩn đi khi bàn phím mở, tùy cách triển khai, nhưng không được che ô nhập. Ô "Nội dung" nhiều dòng tự tăng chiều cao tới tối đa khoảng 40% chiều cao màn hình rồi cuộn bên trong.
- Nhãn trợ năng: ô "Nội dung. Bắt buộc. Tối đa 2000 ký tự."; bộ đếm đọc "Đã nhập 120 trên 2000 ký tự" (cập nhật tối đa mỗi vài giây khi gõ, tránh đọc liên tục; đọc ngay khi đạt giới hạn).
- Lỗi: gắn với ô tương ứng (đọc khi tiêu điểm chuyển vào ô); sau khi chạm "Xem trước" không hợp lệ, đưa tiêu điểm trình đọc màn hình vào lỗi đầu tiên.
- Dấu x của ảnh: vùng chạm mở rộng 44 x 44 pt, nhãn "Bỏ ảnh 1". Ảnh thu nhỏ: nhãn "Ảnh 1 trên 3, chạm để xem lớn".
- Nút "Thêm ảnh" bị vô hiệu: đọc "Thêm ảnh, không khả dụng, đã đủ 3 ảnh".
- Lỗi không chỉ dựa vào màu đỏ: có biểu tượng + chữ.
- Cỡ chữ động: nhãn, ô nhập, bộ đếm phóng theo hệ thống; hàng "Thời điểm mở" cho phép giá trị xuống dòng.
- Dán nhiều văn bản: không giật khi cắt bớt.
- Biểu tượng cảm xúc (emoji) tính 1 ký tự (luồng F4, bước 1).

## 8. Ghi chú cho bước Stitch (2.3)

Khung hình dọc dài (cuộn): (a) Biểu mẫu loại Mục tiêu trạng thái trống; (b) đã nhập đủ có 3 ảnh; (c) trạng thái lỗi nhiều trường; (d) bàn phím đang mở với ô "Nội dung" có tiêu điểm; (e) biểu mẫu loại Kỷ niệm (không có ô câu hỏi). Nhãn loại + "Đổi" nhỏ, gọn ở trên đầu. Thể hiện 4 màu loại ở nhãn loại hoặc điểm nhấn tiêu đề.

## 9. Quyết định đã chốt (2026-11-29) và giả định

- **GĐ-C1 (câu chữ mới, duyệt cùng thiết kế Stitch ở bước 2.3):** Gợi ý câu hỏi cho loại Cảm xúc ("Bạn có cảm thấy tốt hơn không?") không có trong luồng (chỉ có ví dụ cho Mục tiêu và Quyết định); là đề xuất.
- **GĐ-C2:** Nút "Xem trước" luôn bật và kiểm tra khi chạm (đúng luồng F4: "Chạm Xem trước → kiểm tra toàn bộ"), không vô hiệu hóa theo từng trường.
- **GĐ-C3:** "Đổi" loại ngay trên biểu mẫu là đường tắt về `select-type.md` (luồng F4 E10 cho phép quay lại F3); nếu muốn đơn giản có thể bỏ nút này, người dùng vẫn đổi được bằng nút quay lại.
- **GĐ-C4:** Xác nhận "Bỏ" ở hộp thoại về thẳng Màn hình Chính (hủy cả luồng tạo hộp) khi người dùng thoát từ biểu mẫu.
