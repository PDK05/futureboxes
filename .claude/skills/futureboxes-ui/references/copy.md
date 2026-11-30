# Câu chữ giao diện đã duyệt

Chỉ tiếng Việt trên giao diện (PRD C6). In **nguyên văn**; không tự viết, dịch hay rút gọn. Nguồn: PRD, `design/screens/*.md`, bảng "Câu chữ mới (đã duyệt 2026-11-30)" trong `design/stitch/README.md`. Văn bản mẫu do Stitch tự viết trong ảnh (nội dung hộp ở Xem trước, Lưu trữ...) chỉ là dữ liệu minh họa, **không** phải câu chữ giao diện. Câu có `[ ]` là chỗ điền dữ liệu.

Nên gom câu chữ vào một tệp hằng (`src/i18n/vi.ts` hoặc `src/constants/copy.ts`), mỗi câu một khóa; không rải chuỗi trong thành phần. Câu có số nhiều/đối tượng dùng hàm (ví dụ `moreWaiting(n)`).

## Quy tắc văn phong

- Tiếng Việt chuẩn, giọng thân mật, trầm ấm; hạn chế từ tiếng Anh không cần thiết. Không "Home", "Settings", "OK", "Loading". "Internet" (đã dùng trong bản duyệt) được giữ.
- Tên 4 loại luôn viết hoa chữ đầu: **Cảm xúc, Mục tiêu, Kỷ niệm, Quyết định**; nhãn "Hộp [Loại]" ở Lưu trữ/Chi tiết/Mở hộp; **trên thẻ Màn hình Chính chỉ ghi tên loại**.
- Ngày: `dd/MM/yyyy` ("29/11/2026"). Giờ: 24 giờ `HH:mm` ("08:00"). Ghép: "08:00 ngày 01/12/2026". Theo múi giờ thiết bị. Dùng hàm định dạng dùng chung có test; tránh `Intl` tạo lại mỗi lần render (hoist, rule `js-hoist-intl`).
- Đếm ngược: từ 1 ngày trở lên "3 ngày 5 giờ 30 phút"; dưới 1 ngày `H:MM:SS` ("5:30:45", "0:00:45"); đến giờ "Sẵn sàng mở". Dài nhất "3650 ngày 0 giờ 0 phút".
- "Đã chờ X ngày" / "Đã chờ chưa đầy 1 ngày"; "mở sau X ngày" / "mở sau X giờ Y phút" (trong ngoặc ở dòng tóm tắt).
- Nút: động từ ngắn, không dấu chấm ("Tiếp tục", "Khóa hộp"). Tiêu đề hộp thoại là câu hỏi, kết thúc bằng "?". Lỗi: nêu chuyện gì xảy ra + cách xử lý, giọng trấn an, không đổ lỗi, không "thất bại".
- Dấu ba chấm "..." ở trạng thái đang xử lý ("Đang lưu hộp...").
- Nhãn trợ năng cũng là tiếng Việt, đầy đủ câu, không chứa văn bản/ảnh hộp `locked`.
- Câu thông báo hệ điều hành: tiêu đề "FutureBoxes"; nội dung "Hộp [Loại] của bạn đã sẵn sàng để mở!" (không có văn bản hộp); Android: kênh "Hộp thời gian" (đề xuất).

## Theo màn hình

### Chờ và lỗi khởi động (`launch`)
- "FutureBoxes"; "Đang chuẩn bị dữ liệu..."
- Lỗi: "Không thể tải dữ liệu"; "Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại."; nút "Thử lại" (nhãn trợ năng "Thử lại tải dữ liệu").
- Dữ liệu mới hơn ứng dụng: "Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục."

### Giới thiệu (`onboarding`, 4 trang)
- Nút: "Bỏ qua", "Tiếp", trang cuối "Bắt đầu". Nhãn trang "Trang 2 trên 4: Bốn loại hộp thời gian".
- Trang 1 "Hộp thời gian là gì?": "Viết một lời nhắn cho chính bạn trong tương lai. Hộp được khóa lại và chỉ mở khi đến đúng ngày bạn chọn."
- Trang 2 "Bốn loại hộp thời gian": "Cảm xúc, Mục tiêu, Kỷ niệm và Quyết định: mỗi loại có cách nhìn lại riêng khi bạn mở hộp."
- Trang 3 "Khóa, đếm ngược và nhận thông báo": "Sau khi khóa, bạn không thể xem, sửa hay xóa. Khi đến giờ, ứng dụng sẽ báo để bạn mở hộp."
- Trang 4 "Dữ liệu chỉ lưu trên máy": "Mọi hộp được lưu ngay trên điện thoại này và dùng được khi không có Internet. Nếu bạn gỡ ứng dụng, toàn bộ hộp thời gian sẽ mất."

### Chính (`home`)
- Thanh trên: "FutureBoxes"; nút "Lưu trữ".
- Thẻ: tên loại; "Sẵn sàng mở"; đếm ngược. Dòng dưới lưới: "và N hộp khác đang chờ" (ví dụ "và 4 hộp khác đang chờ").
- Trống: "Tạo hộp thời gian đầu tiên"; "Viết một lời nhắn cho chính bạn trong tương lai."; nút "Tạo hộp".
- Biểu ngữ thông báo: "Bật thông báo để biết khi hộp sẵn sàng"; nút "Mở Cài đặt" (nút chữ mở cài đặt hệ điều hành).
- Lỗi: "Không tải được hộp thời gian"; "Thử lại". Thông báo ngắn: "Hộp này không còn tồn tại"; "Không mở được hộp".
- Trợ năng: "Hộp Mục tiêu, đang khóa, còn 3 ngày 5 giờ 30 phút. Chạm để xem ngày giờ mở."; "Hộp Mục tiêu, sẵn sàng mở. Chạm để mở."; khi thẻ đổi sang `ready`: "Một hộp đã sẵn sàng để mở".

### Tấm hộp đang khóa (`locked-capsule-sheet`)
- "Hộp [Loại]" (ví dụ "Hộp Mục tiêu"); "Hộp này sẽ mở vào [ngày giờ]" (ví dụ "08:00 ngày 01/12/2026"); đếm ngược; tiêu đề tấm "Chưa đến giờ mở"; nút "Đóng".
- Khi vừa đến giờ: "Hộp đã sẵn sàng để mở"; nút "Mở hộp". Lỗi: "Không mở được hộp".
- Nhãn trợ năng: "Hộp Mục tiêu. Hộp này sẽ mở vào 08:00 ngày 01/12/2026. Còn 3 ngày 5 giờ 30 phút."

### Chọn loại hộp (`select-type`)
- "Chọn loại hộp"; "Hộp này dành cho điều gì?"; nút "Tiếp tục".
- Cảm xúc: "Ghi lại cảm xúc, suy nghĩ hiện tại"; "Tự đánh giá: Có / Không".
- Mục tiêu: "Đặt mục tiêu và theo dõi kết quả"; "Tự đánh giá: Có / Không".
- Kỷ niệm: "Lưu giữ khoảnh khắc đáng nhớ"; "Không có câu hỏi tự đánh giá".
- Quyết định: "Ghi nhận quyết định quan trọng để đánh giá sau"; "Tự đánh giá: chấm điểm 1–5".
- Trạng thái: "Đã chọn"; "Hãy chọn một loại hộp".

### Tạo hộp (`create-capsule`)
- Tiêu đề "Tạo hộp [Loại]" (ví dụ "Tạo hộp Mục tiêu"); nút "Xem trước"; "Đổi" (đổi loại).
- "Nội dung" (bắt buộc, "0/2000"); giữ chỗ "Viết cho chính bạn trong tương lai..."; "Tối đa 2000 ký tự".
- "Câu hỏi cho chính bạn" (Cảm xúc, Mục tiêu; "0/200"; "Tối đa 200 ký tự"); gợi ý: Cảm xúc "Bạn có cảm thấy tốt hơn không?"; Mục tiêu "Bạn đã đạt được mục tiêu chưa?"; Quyết định "Quyết định này đúng đến mức nào?". Dòng giải thích: "Khi mở hộp, bạn sẽ trả lời Có hoặc Không." / "Khi mở hộp, bạn sẽ chấm điểm từ 1 đến 5."
- "Thời điểm mở": "Chưa chọn" hoặc "08:00 ngày 01/12/2027 (mở sau 365 ngày)"; "Chọn thời điểm trong vòng 10 năm".
- "Ảnh (không bắt buộc)"; "Thêm ảnh" / "+ Thêm ảnh"; "0/3"; "Tối đa 3 ảnh"; nhãn ảnh "Bỏ ảnh 1", "Ảnh 1 trên 3, chạm để xem lớn".
- Lỗi kiểm tra: "Hãy viết gì đó cho tương lai"; "Hãy đặt một câu hỏi cho bản thân trong tương lai"; "Hãy chọn thời điểm mở"; "Thời điểm mở phải sau hiện tại ít nhất 1 phút".
- Cắt bớt: "Đã cắt bớt phần vượt quá 2000 ký tự"; "Đã cắt bớt phần vượt quá 200 ký tự".
- Ảnh/quyền: "Có ảnh không còn tồn tại, hãy bỏ ảnh đó"; "Cần quyền truy cập ảnh để thêm ảnh" (kèm "Mở Cài đặt"); "Không thêm được một số ảnh".

### Chọn thời điểm mở (`unlock-time-picker`)
- "Chọn thời điểm mở"; chip "1 tuần", "1 tháng", "1 năm", "Tùy chỉnh ngày giờ"; "Ngày", "Giờ"; dòng tóm tắt "Mở vào [giờ] ngày [ngày] (mở sau X ngày)" hoặc "(mở sau X giờ Y phút)"; nút "Xong", "Hủy"; lỗi: "Thời điểm mở phải sau hiện tại ít nhất 1 phút"; "Chọn thời điểm trong vòng 10 năm".
- Nhãn trợ năng chip: "1 tuần, mở vào 08:00 ngày 08/12/2026".

### Xem trước (`preview-capsule`)
- Thanh trên "Xem trước" (quay lại = "Sửa"); mục "Nội dung", "Ảnh", "Câu hỏi cho chính bạn"; "Hộp [Loại]"; "Mở vào [giờ] ngày [ngày]"; "Khi mở hộp: Có / Không" hoặc "Khi mở hộp: chấm điểm 1–5".
- Khối nhắc nhở: "Sau khi khóa, bạn không thể xem, sửa hay xóa cho đến [giờ] ngày [ngày]".
- Nút "Sửa", "Khóa hộp". Lỗi: "Không lưu được hộp, hãy thử lại"; "Không lưu được ảnh, có thể bộ nhớ đầy. Thử lại hoặc bỏ bớt ảnh".

### Hộp thoại
- Bỏ hộp đang soạn: "Bỏ hộp đang soạn?"; "Nội dung bạn đã nhập sẽ bị mất."; "Ở lại" / "Bỏ".
- Khóa hộp: "Khóa hộp này?"; "Bạn sẽ không thể xem, sửa hay xóa hộp cho đến [giờ] ngày [ngày]."; "Hủy" / "Khóa".
- Xóa hộp: "Xóa hộp này? Thao tác không thể hoàn tác." (tiêu đề "Xóa hộp này?" + "Thao tác không thể hoàn tác."); "Ảnh của hộp cũng sẽ bị xóa khỏi máy."; "Hủy" / "Xóa". Sau xóa: thông báo ngắn "Đã xóa hộp"; lỗi "Không xóa được, hãy thử lại".

### Giải thích quyền thông báo (`notification-primer`)
- "Bật thông báo để không bỏ lỡ hộp của bạn"; "Khi đến giờ mở, FutureBoxes sẽ báo cho bạn ngay cả khi ứng dụng đang đóng."; nút "Tiếp tục" (đã chốt: chỉ một nút; "Để sau" **không** dùng); khi bị từ chối: "Mở Cài đặt".

### Khóa hộp (`lock-animation`)
- "Đang lưu hộp..."; "Hộp đã được khóa"; "Mở vào [giờ] ngày [ngày]" (ví dụ "Mở vào 08:00 ngày 01/12/2027"); "Bỏ qua hoạt ảnh" (nút ẩn).
- Biểu ngữ ở Chính khi chưa có quyền: "Bật thông báo để biết khi hộp sẵn sàng" + "Mở Cài đặt".

### Mở hộp (`open-capsule`)
- Hoạt ảnh: "Chạm để bỏ qua"; nhãn "Đang mở hộp". Nội dung: "Hộp [Loại]"; "Tạo ngày [ngày tạo]"; "Đã chờ X ngày" / "Đã chờ chưa đầy 1 ngày"; nút "Tiếp tục".
- Lỗi: "Không tải được ảnh"; "Không lưu được, hãy thử lại"; "Không mở được hộp"; "Thử lại".

### Xem ảnh (`photo-viewer`)
- "2 / 3"; nhãn "Ảnh 2 trên 3", "Ảnh trước", "Ảnh sau", "Phóng to", "Thu nhỏ"; lỗi "Không tải được ảnh".

### Tự đánh giá (`reflection`)
- Nhãn "Câu hỏi bạn đã đặt" + câu hỏi của người dùng (mặc định "Kết quả có như bạn mong đợi không?"); lựa chọn "Có" / "Không"; thang sao "Thấp nhất" / "Cao nhất", nhãn "Chấm điểm từ 1 đến 5", "1 trên 5" ... "5 trên 5"; nút "Hoàn tất"; lỗi "Không lưu được câu trả lời" + "Thử lại".

### Hiệu ứng (`celebration`)
- Chúc mừng: "Tuyệt vời! Bạn đã làm được." (Có hoặc điểm 4 đến 5).
- Trung tính: "Mọi trải nghiệm đều đáng giá." (điểm 3).
- Động viên: "Không sao cả, bạn đã dũng cảm nhìn lại." (Không hoặc điểm 1 đến 2).
- Hoài niệm: "Một kỷ niệm từ [ngày tạo]." (ví dụ "Một kỷ niệm từ 29/11/2026.").
- Chung: "Chạm để bỏ qua"; nút ẩn "Tiếp tục".

### Lưu trữ (`archive`)
- Thanh trên "Lưu trữ"; dòng "Hộp [Loại]"; "Tạo ngày [ngày]"; "Mở ngày [ngày]"; chip "Có" / "Không" / "4/5" (nhãn "4 trên 5"); Kỷ niệm không chip; nút vuốt "Xóa".
- Trống: "Chưa có hộp nào được mở"; "Hộp sẽ xuất hiện ở đây sau khi bạn mở."; nút "Tạo hộp thời gian". Lỗi: "Không tải được Lưu trữ" + "Thử lại". Chưa có câu trả lời: "Chưa có câu trả lời".

### Chi tiết hộp (`capsule-detail`)
- Thanh trên "Chi tiết hộp" (với nút quay lại); "Hộp [Loại]"; "Tạo ngày [ngày]"; "Mở ngày [ngày]"; "Đã chờ X ngày" / "Đã chờ chưa đầy 1 ngày"; mục "Nội dung", "Ảnh", "Tự đánh giá"; "Câu trả lời: Có" / "Không" / "4 trên 5 sao"; "Chưa có câu trả lời"; nút nguy hiểm "Xóa hộp" (nhãn "Xóa hộp, sẽ hỏi xác nhận").
- Lỗi: "Không mở được hộp"; "Không tải được ảnh"; "Không xóa được, hãy thử lại"; sau xóa "Đã xóa hộp".

## Chỗ đã chốt cần nhớ
- Không có "Cài đặt", "Hồ sơ", "Tìm kiếm", "Bộ lọc" ở bất kỳ đâu.
- Câu chữ ghi "đề xuất" trong `design/screens/` đã được duyệt cùng thiết kế Stitch ngày 2026-11-30 (bảng "Câu chữ mới" trong `design/stitch/README.md`); nếu cần thêm câu mới, hỏi người dùng/agent-ba, thêm vào đây rồi mới dùng.
