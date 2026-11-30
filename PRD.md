# Tài liệu yêu cầu sản phẩm (PRD)
# FutureBoxes - Ứng dụng hộp thời gian

**Phiên bản:** 1.1
**Cập nhật lần cuối:** 2026-11-29
**Trạng thái:** Bản nháp

---

## Mục lục

1. [Tóm tắt](#1-tóm-tắt)
2. [Bảng tính năng](#2-bảng-tính-năng)
3. [Câu chuyện người dùng & tiêu chí nghiệm thu](#3-câu-chuyện-người-dùng--tiêu-chí-nghiệm-thu)
4. [Công nghệ](#4-công-nghệ)
5. [Giả định & ràng buộc](#5-giả-định--ràng-buộc)
6. [Lịch sử thay đổi](#6-lịch-sử-thay-đổi)

**Cách đọc:** mỗi tính năng có một *câu chuyện người dùng* (mô tả ai cần gì và để làm gì) và một bảng *tiêu chí nghiệm thu* (AC, điều kiện để coi tính năng là làm xong). Cột "Cách kiểm tra" nêu thao tác cụ thể để xác nhận tiêu chí, ví dụ "Tạo hộp, tắt ứng dụng, mở lại: dữ liệu vẫn còn". Mã AC dạng `x.y` (vd. AC 4.5) được các tài liệu khác dùng để tham chiếu.

---

## 1. Tóm tắt

### 1.1 Tầm nhìn

FutureBoxes là ứng dụng di động cho phép người dùng tạo "hộp thời gian" chứa suy nghĩ, cảm xúc, mục tiêu, kỷ niệm và quyết định quan trọng. Mỗi hộp được khóa lại và chỉ mở được khi đến đúng thời điểm đã chọn trong tương lai.

### 1.2 Vấn đề

Con người thường quên đi cảm xúc, suy nghĩ và bối cảnh của những khoảnh khắc quan trọng theo thời gian. Việc nhìn lại quá khứ giúp:
- Đánh giá sự phát triển bản thân
- Học hỏi từ các quyết định đã đưa ra
- Trân trọng những kỷ niệm đẹp
- Động viên bản thân khi đối mặt thử thách

### 1.3 Giải pháp

FutureBoxes cung cấp 4 loại hộp phù hợp với các nhu cầu khác nhau:

| Loại hộp | Mục đích | Câu hỏi tự đánh giá |
|----------|----------|---------------------|
| **Cảm xúc** (Emotion) | Ghi lại cảm xúc, suy nghĩ hiện tại | Có / Không |
| **Mục tiêu** (Goal) | Đặt mục tiêu và theo dõi kết quả | Có / Không |
| **Kỷ niệm** (Memory) | Lưu giữ khoảnh khắc đáng nhớ | Không có |
| **Quyết định** (Decision) | Ghi nhận quyết định quan trọng để đánh giá sau | Chấm điểm 1–5 |

*Câu hỏi tự đánh giá* (reflection): câu hỏi người dùng tự đặt lúc tạo hộp và tự trả lời lúc mở, ví dụ "Bạn đã đạt mục tiêu chưa?" → lúc mở chọn Có hoặc Không.

### 1.4 Người dùng mục tiêu

- Người trẻ (18–35 tuổi) muốn ghi lại hành trình cuộc sống
- Người đang theo đuổi mục tiêu cá nhân (học tập, sức khỏe, sự nghiệp)
- Người thích viết nhật ký nhưng muốn trải nghiệm mới lạ hơn

### 1.5 Chỉ số đo thành công

| Chỉ số | Mục tiêu |
|--------|----------|
| Tỉ lệ ứng dụng bị dừng đột ngột (crash) | < 0,1% |
| Tỉ lệ tạo hộp thành công | > 99% |
| Tỉ lệ thông báo hiện đúng | > 95% |
| Thời gian khởi động ứng dụng | < 2 giây |

---

## 2. Bảng tính năng

Mức ưu tiên theo phương pháp MoSCoW: **Bắt buộc** (Must have) là phải có ở v1; **Nên có** (Should have) là quan trọng nhưng có thể lùi nếu thiếu thời gian.

| Mã | Tính năng | Mô tả | Ưu tiên | Phụ thuộc |
|----|-----------|-------|---------|-----------|
| **F1** | Lưu trữ dữ liệu trên thiết bị (Local Data Storage) | Lưu dữ liệu hộp trên thiết bị bằng SQLite/AsyncStorage | Bắt buộc | - |
| **F2** | Màn hình Chính (Home Screen) | Hiển thị 6 hộp có hạn mở gần nhất (lưới 2 cột x 3 hàng) | Bắt buộc | F1 |
| **F3** | Chọn loại hộp (Capsule Type Selection) | Chọn 1 trong 4 loại hộp khi tạo mới | Bắt buộc | F1 |
| **F4** | Tạo hộp (Create Capsule) | Tạo hộp với văn bản, ảnh (tối đa 3), câu hỏi tự đánh giá, thời điểm mở | Bắt buộc | F1, F3 |
| **F5** | Khóa hộp (Lock Capsule) | Khóa hộp sau khi tạo, không cho xem/sửa/xóa | Bắt buộc | F4 |
| **F6** | Đếm ngược (Capsule Timer) | Đếm ngược thời gian đến lúc mở hộp | Bắt buộc | F5 |
| **F7** | Thông báo (Push Notification) | Thông báo khi hộp đến thời điểm mở (`expo-notifications`) | Bắt buộc | F5 |
| **F8** | Mở hộp (Open Capsule) | Mở và xem nội dung hộp khi đến thời điểm | Bắt buộc | F5, F6 |
| **F9** | Trả lời câu hỏi tự đánh giá (Reflection Response) | Trả lời câu hỏi tự đánh giá (Có/Không hoặc chấm điểm 1–5) | Bắt buộc | F8 |
| **F10** | Hiệu ứng chúc mừng (Celebration Effects) | Hoạt ảnh sau khi trả lời câu hỏi tự đánh giá | Nên có | F9 |
| **F11** | Lưu trữ / lịch sử (Archive/History) | Lưu và hiển thị các hộp đã mở | Bắt buộc | F8 |
| **F12** | Xóa hộp đã mở (Delete Opened Capsule) | Xóa hộp đã mở khỏi Lưu trữ | Nên có | F11 |
| **F13** | Giới thiệu ban đầu (Onboarding) | Giới thiệu ứng dụng cho người dùng lần đầu | Nên có | - |
| **F14** | Trạng thái trống (Empty States) | Giao diện khi chưa có hộp nào | Nên có | F2, F11 |

### Sơ đồ phụ thuộc giữa các tính năng

```
F1 (Lưu trữ dữ liệu)
 ├── F2 (Màn hình Chính)
 ├── F3 (Chọn loại hộp)
 │    └── F4 (Tạo hộp)
 │         └── F5 (Khóa hộp)
 │              ├── F6 (Đếm ngược)
 │              ├── F7 (Thông báo)
 │              └── F8 (Mở hộp)
 │                   ├── F9 (Tự đánh giá)
 │                   │    └── F10 (Hiệu ứng)
 │                   └── F11 (Lưu trữ)
 │                        └── F12 (Xóa)
 └── F14 (Trạng thái trống)

F13 (Giới thiệu ban đầu) - độc lập
```

---

## 3. Câu chuyện người dùng & tiêu chí nghiệm thu

### F1: Lưu trữ dữ liệu trên thiết bị

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn dữ liệu hộp được lưu trên thiết bị để có thể dùng ứng dụng ngoại tuyến, không cần Internet.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 1.1 | Dữ liệu hộp được lưu vào cơ sở dữ liệu SQLite trên thiết bị | Tạo hộp, tắt ứng dụng, mở lại: dữ liệu vẫn còn |
| 1.2 | Ảnh được lưu vào hệ thống tệp của thiết bị, cơ sở dữ liệu giữ đường dẫn tới ảnh | Hộp có ảnh vẫn hiển thị đúng sau khi khởi động lại ứng dụng |
| 1.3 | Ứng dụng hoạt động hoàn toàn ngoại tuyến | Bật chế độ máy bay: tạo/xem hộp vẫn hoạt động |
| 1.4 | Dữ liệu được giữ nguyên sau khi cập nhật ứng dụng | Cập nhật lên phiên bản mới: dữ liệu cũ vẫn còn |

---

### F2: Màn hình Chính

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn thấy các hộp sắp mở trên màn hình Chính để biết những gì đang chờ mình.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 2.1 | Hiển thị tối đa 6 hộp trong lưới 2 cột x 3 hàng. Nếu có hơn 6 hộp chưa mở, hiện thêm dòng "và N hộp khác đang chờ" (không có màn hình xem tất cả) | Tạo 10 hộp: màn hình Chính chỉ hiện 6 hộp + dòng "và 4 hộp khác đang chờ" |
| 2.2 | Sắp xếp theo thời điểm mở (`unlock_at`) tăng dần, gần nhất trước | Hộp có thời điểm mở sớm nhất hiện đầu tiên |
| 2.3 | Hiển thị cả hộp `locked` và `ready` | Hộp chưa đến giờ và đã đến giờ đều hiện |
| 2.4 | Mỗi thẻ hộp hiển thị: biểu tượng loại, đếm ngược hoặc nhãn "Sẵn sàng mở" | Nhìn thẻ biết được loại và trạng thái |
| 2.5 | Chạm vào hộp `ready` để mở | Chạm hộp đã đến giờ: chuyển sang màn hình Mở hộp |
| 2.6 | Chạm vào hộp `locked` hiện thông báo ngắn gồm ngày giờ mở + đếm ngược; không mở màn hình chi tiết, không hiện nội dung | Chạm hộp chưa đến giờ: thông báo "Hộp này sẽ mở vào [ngày giờ]" kèm đếm ngược |
| 2.7 | Có nút nổi (+) để tạo hộp mới | Chạm nút nổi: chuyển sang luồng Tạo hộp |
| 2.8 | Có lối vào màn hình Lưu trữ | Chuyển được tới màn hình Lưu trữ |

---

### F3: Chọn loại hộp

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn chọn loại hộp phù hợp với mục đích của mình để có trải nghiệm tốt nhất.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 3.1 | Hiển thị 4 loại hộp với biểu tượng và mô tả | Thấy rõ 4 lựa chọn: "Cảm xúc", "Mục tiêu", "Kỷ niệm", "Quyết định" |
| 3.2 | Mỗi loại có nét phân biệt bằng mắt (màu/biểu tượng khác nhau) | Phân biệt được các loại bằng mắt |
| 3.3 | Chạm để chọn loại, loại đang chọn được làm nổi bật | Chạm 1 loại: được làm nổi bật; chạm loại khác: chuyển sang loại đó |
| 3.4 | Có nút "Tiếp tục" sau khi chọn | Chọn loại xong, chạm "Tiếp tục": sang bước tiếp theo |
| 3.5 | Không thể tiếp tục nếu chưa chọn loại | Chưa chọn loại: nút "Tiếp tục" bị vô hiệu |

---

### F4: Tạo hộp

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn tạo hộp với văn bản, ảnh, câu hỏi tự đánh giá và thời điểm mở để gửi lời nhắn cho tương lai.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 4.1 | Nhập nội dung văn bản (bắt buộc, tối đa 2000 ký tự) | Không nhập văn bản: không tạo được; vượt 2000 ký tự: cắt bớt/cảnh báo |
| 4.2 | Chọn ảnh từ thư viện ảnh (không bắt buộc, tối đa 3 ảnh). Khi lưu, ảnh được nén: cạnh dài tối đa 2048 px, JPEG chất lượng 80% | Chọn được 1–3 ảnh, chọn ảnh thứ 4: bị chặn; ảnh 4000x3000 được lưu thành JPEG 2048x1536 |
| 4.3 | Bỏ ảnh đã chọn | Chạm dấu X trên ảnh: ảnh bị bỏ khỏi danh sách đã chọn |
| 4.4 | Nhập câu hỏi tự đánh giá (bắt buộc với Cảm xúc/Mục tiêu/Quyết định, tối đa 200 ký tự) | Loại Kỷ niệm: không có trường này; các loại khác: bắt buộc; vượt 200 ký tự: chặn khi gõ, cắt bớt khi dán |
| 4.5 | Chọn ngày giờ mở trong tương lai: cách hiện tại ít nhất 1 phút, nhiều nhất 10 năm | Chọn thời điểm trong quá khứ hoặc chưa đủ 1 phút: lỗi; chọn quá 10 năm: lỗi |
| 4.6 | Bộ chọn ngày dễ dùng, có các lựa chọn nhanh (1 tuần, 1 tháng, 1 năm) | Có lựa chọn nhanh + bộ chọn ngày giờ tùy chỉnh |
| 4.7 | Xem trước hộp trước khi khóa | Xem lại toàn bộ nội dung trước khi xác nhận |
| 4.8 | Xác nhận để khóa hộp | Chạm "Khóa hộp": hiện hộp thoại xác nhận, rồi khóa |
| 4.9 | Không lưu bản nháp | Thoát giữa chừng hoặc ứng dụng bị tắt khi đang soạn: dữ liệu đang soạn mất (chủ động thoát khi đã nhập: hộp thoại "Bỏ hộp đang soạn?") |

---

### F5: Khóa hộp

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn hộp bị khóa hoàn toàn sau khi tạo để giữ nguyên bản lời nhắn.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 5.1 | Sau khi khóa, không thể xem nội dung hộp | Chạm hộp `locked`: chỉ thấy thông báo ngắn có ngày giờ mở + đếm ngược (như AC 2.6), không thấy nội dung |
| 5.2 | Không thể sửa hộp đã khóa | Không có thao tác sửa cho hộp `locked` |
| 5.3 | Không thể xóa hộp đã khóa | Không có thao tác xóa cho hộp `locked` |
| 5.4 | Có hoạt ảnh/hiệu ứng khi khóa thành công | Khóa xong: có phản hồi hình ảnh (hoạt ảnh hộp đóng lại) |
| 5.5 | Trạng thái hộp chuyển sang `locked` | Bản ghi trong cơ sở dữ liệu có `status = "locked"` |
| 5.6 | Đặt lịch thông báo cho thời điểm mở | Thông báo được đặt lịch bằng `expo-notifications` |

---

### F6: Đếm ngược

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn thấy thời gian còn lại đến khi hộp mở để có cảm giác mong chờ, hồi hộp.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 6.1 | Khi còn từ 1 ngày trở lên, hiển thị đếm ngược dạng "X ngày Y giờ Z phút" (đủ 3 đơn vị, làm tròn xuống) | Còn 3 ngày 5 giờ 30 phút: "3 ngày 5 giờ 30 phút"; còn đúng 1 ngày: "1 ngày 0 giờ 0 phút" |
| 6.2 | Đếm ngược cập nhật theo thời gian thực (mỗi phút) | Đợi 1 phút: số phút giảm 1 |
| 6.3 | Khi còn dưới 1 ngày, hiển thị giờ:phút:giây | Còn khoảng 5 giờ rưỡi: "5:30:45", số giây chạy từng giây |
| 6.4 | Khi hết đếm ngược, trạng thái chuyển `ready` | Đến giờ: hộp hiện nhãn "Sẵn sàng mở" |
| 6.5 | Tác vụ nền kiểm tra và cập nhật trạng thái | Ứng dụng chạy nền, đến giờ vẫn có thông báo |

---

### F7: Thông báo

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn nhận thông báo khi hộp đến thời điểm mở để không bỏ lỡ.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 7.1 | Xin quyền gửi thông báo khi cần | Lần đầu tạo hộp: xin quyền |
| 7.2 | Đặt lịch thông báo cục bộ bằng `expo-notifications` | Thông báo được đặt lịch thành công |
| 7.3 | Thông báo hiện đúng thời điểm mở | Đến giờ: thông báo xuất hiện |
| 7.4 | Nội dung thông báo: "Hộp [Loại] của bạn đã sẵn sàng để mở!" ([Loại] là Cảm xúc / Mục tiêu / Kỷ niệm / Quyết định) | Nội dung đúng mẫu, vd. "Hộp Mục tiêu của bạn đã sẵn sàng để mở!" |
| 7.5 | Chạm thông báo mở ứng dụng tới đúng hộp đó | Chạm thông báo: ứng dụng mở và chuyển tới hộp |
| 7.6 | Thông báo hoạt động khi ứng dụng chạy nền hoặc đã tắt hẳn | Tắt ứng dụng, đến giờ vẫn nhận thông báo |
| 7.7 | Hủy thông báo nếu hộp bị xóa (với hộp `opened` còn thông báo chờ, nếu có) | Không áp dụng ở v1 (hộp `locked` không xóa được) |

---

### F8: Mở hộp

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn mở hộp khi đến thời điểm để đọc lại lời nhắn từ quá khứ.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 8.1 | Chỉ mở được hộp có trạng thái `ready` | Chạm hộp `locked`: bị chặn; chạm hộp `ready`: được mở |
| 8.2 | Có hoạt ảnh mở hộp khi bắt đầu | Có hiệu ứng hình ảnh hộp mở ra |
| 8.3 | Hiển thị đầy đủ nội dung văn bản | Văn bản hiện đúng như lúc tạo |
| 8.4 | Hiển thị ảnh (nếu có) | Ảnh hiện đúng, chạm để phóng to |
| 8.5 | Hiển thị thông tin: ngày tạo, loại hộp | Thấy "Tạo ngày [ngày]", biểu tượng loại |
| 8.6 | Xem xong, chạm "Tiếp tục": loại có câu hỏi tự đánh giá → sang bước tự đánh giá; Kỷ niệm → không có câu hỏi, ghi nhận `opened` rồi phát hiệu ứng hoài niệm (AC 10.4), sau đó mở màn hình Chi tiết của hộp | Cảm xúc/Mục tiêu/Quyết định: hiện câu hỏi; Kỷ niệm: hiệu ứng hoài niệm → Chi tiết |

---

### F9: Trả lời câu hỏi tự đánh giá

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn trả lời câu hỏi tự đánh giá để nhìn lại sự kiện/quyết định trong quá khứ.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 9.1 | Hiển thị câu hỏi tự đánh giá đã đặt | Câu hỏi hiện đúng như lúc nhập |
| 9.2 | Cảm xúc/Mục tiêu: hiển thị 2 nút "Có" / "Không" | 2 nút rõ ràng, dễ chạm |
| 9.3 | Quyết định: hiển thị thang điểm 1–5 (sao hoặc số) | 5 mức điểm, chạm để chọn |
| 9.4 | Phải trả lời mới được tiếp tục (bắt buộc) | Chưa chọn: nút "Hoàn tất" bị vô hiệu |
| 9.5 | Lưu câu trả lời vào cơ sở dữ liệu khi chạm "Hoàn tất"; sau đó không sửa được | Câu trả lời (`reflectionAnswer`) được lưu |
| 9.6 | Trả lời xong thì phát hiệu ứng chúc mừng (F10) | Chọn xong: có hoạt ảnh |

---

### F10: Hiệu ứng chúc mừng

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn có hiệu ứng thú vị sau khi trả lời câu hỏi tự đánh giá để trải nghiệm thêm cảm xúc.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 10.1 | Có / điểm 4–5: hiệu ứng chúc mừng (pháo giấy, lấp lánh) | Chọn Có: hoạt ảnh pháo giấy |
| 10.2 | Không / điểm 1–2: hiệu ứng động viên (nhẹ nhàng, khích lệ) | Chọn Không: hoạt ảnh nhẹ + lời nhắn khích lệ |
| 10.3 | Điểm 3: hiệu ứng trung tính | Điểm 3: hoạt ảnh trung tính |
| 10.4 | Kỷ niệm (không có câu hỏi tự đánh giá): hiệu ứng hoài niệm, phát sau khi chạm "Tiếp tục" ở màn hình nội dung (AC 8.6) | Mở hộp Kỷ niệm: hiệu ứng ấm áp, hoài niệm |
| 10.5 | Thời lượng hoạt ảnh: 2–3 giây | Hiệu ứng không quá dài, không quá ngắn |
| 10.6 | Có thể bỏ qua hoạt ảnh | Chạm bất kỳ đâu: bỏ qua, sang bước tiếp theo |
| 10.7 | Hộp chuyển `opened` (lưu `opened_at`, kèm câu trả lời nếu có) ngay khi chạm "Hoàn tất" ở bước tự đánh giá (Kỷ niệm: khi chạm "Tiếp tục"), trước khi phát hoạt ảnh. Thoát trước thời điểm đó thì hộp vẫn `ready`. Hoạt ảnh xong (hoặc bị bỏ qua) → mở màn hình Chi tiết của hộp vừa mở trong Lưu trữ | Chạm "Hoàn tất": `status = opened`; hoạt ảnh xong: thấy Chi tiết hộp; thoát ở màn hình tự đánh giá: hộp vẫn `ready` trên màn hình Chính |

---

### F11: Lưu trữ / lịch sử

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn xem lại các hộp đã mở để hồi tưởng và suy ngẫm.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 11.1 | Hiển thị danh sách tất cả hộp đã mở | Mọi hộp có `status = opened` đều hiện ở đây |
| 11.2 | Sắp xếp theo ngày mở (mới nhất trước) | Hộp mở gần đây nhất ở đầu danh sách |
| 11.3 | Mỗi dòng hiển thị: loại, ngày tạo, ngày mở, đoạn đầu văn bản | Đủ thông tin để nhận ra hộp |
| 11.4 | Chạm để xem lại chi tiết hộp | Chạm: xem toàn bộ nội dung + câu trả lời tự đánh giá |
| 11.5 | Hiển thị câu trả lời tự đánh giá (nếu có) | Thấy được "Bạn đã đạt mục tiêu chưa? — Có" |
| 11.6 | Cuộn được khi có nhiều hộp | Danh sách cuộn được |
| 11.7 | Câu trả lời tự đánh giá chỉ để xem, không sửa được | Màn hình Chi tiết không có thao tác sửa câu trả lời |

---

### F12: Xóa hộp đã mở

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn xóa các hộp đã mở mà tôi không muốn giữ để dọn gọn Lưu trữ.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 12.1 | Chỉ xóa được hộp đã mở (`status = opened`) | Thao tác xóa chỉ có với hộp `opened` |
| 12.2 | Có hộp thoại xác nhận trước khi xóa | "Xóa hộp này? Thao tác không thể hoàn tác." |
| 12.3 | Xóa hộp và các ảnh liên quan khỏi bộ nhớ thiết bị | Bản ghi và tệp ảnh bị xóa hoàn toàn |
| 12.4 | Cập nhật giao diện sau khi xóa (gỡ khỏi danh sách) | Hộp biến mất khỏi danh sách Lưu trữ |
| 12.5 | Vuốt để xóa (không bắt buộc) | Vuốt sang trái: hiện nút Xóa |

---

### F13: Giới thiệu ban đầu

**Câu chuyện người dùng:**
> Là người dùng mới, tôi muốn nhanh chóng hiểu cách dùng ứng dụng để bắt đầu tạo hộp đầu tiên.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 13.1 | Hiển thị phần giới thiệu khi mở ứng dụng lần đầu | Lần mở đầu tiên: hiện phần giới thiệu |
| 13.2 | 3–4 trang giới thiệu khái niệm và tính năng | Các trang ngắn gọn, tập trung vào hình ảnh |
| 13.3 | Có nút Bỏ qua | Chạm Bỏ qua: vào thẳng màn hình Chính |
| 13.4 | Xem xong thì không hiện lại | Các lần mở sau: vào thẳng màn hình Chính |
| 13.5 | ~~Có thể xem lại từ màn hình Cài đặt~~ **Ngoài phạm vi v1**: v1 không có màn hình Cài đặt (xem §5.3) | Không kiểm thử ở v1 |

---

### F14: Trạng thái trống

**Câu chuyện người dùng:**
> Là người dùng, tôi muốn thấy giao diện thân thiện khi chưa có hộp nào để biết nên làm gì tiếp.

**Tiêu chí nghiệm thu:**

| # | Tiêu chí | Cách kiểm tra |
|---|----------|---------------|
| 14.1 | Màn hình Chính trống: hình minh họa + "Tạo hộp thời gian đầu tiên" | Không có hộp nào: hiện trạng thái trống kèm nút kêu gọi hành động |
| 14.2 | Lưu trữ trống: hình minh họa + "Chưa có hộp nào được mở" | Lưu trữ trống: hiện trạng thái trống |
| 14.3 | Trạng thái trống hấp dẫn về hình ảnh (hình minh họa/biểu tượng) | Không chỉ có chữ, có hình ảnh |
| 14.4 | Nút kêu gọi hành động dẫn tới thao tác phù hợp | Màn hình Chính trống: nút dẫn tới tạo hộp |

---

## 4. Công nghệ

### 4.1 Nền tảng chính

| Công nghệ | Vai trò |
|-----------|---------|
| **React Native** | Khung phát triển ứng dụng di động đa nền tảng |
| **Expo** | Nền tảng và bộ công cụ phát triển |
| **TypeScript** | JavaScript có kiểu dữ liệu tĩnh |
| **Node.js** | Môi trường chạy công cụ phát triển |

### 4.2 Yêu cầu hệ điều hành

| Hệ điều hành | Phiên bản tối thiểu | Phiên bản hướng tới |
|--------------|---------------------|---------------------|
| **iOS** | 13.4+ | iOS 17+ |
| **Android** | API 21 (5.0)+ | API 34 (Android 14)+ |

### 4.3 Môi trường phát triển

| Công cụ | Phiên bản | Vai trò |
|---------|-----------|---------|
| **Expo Go** | Mới nhất | Chạy thử trên thiết bị thật |
| **Android Studio** | Mới nhất | Phát triển cho Android |
| **Xcode** | 15+ | Phát triển cho iOS (chỉ trên macOS) |

---

## 5. Giả định & ràng buộc

### 5.1 Giả định

| # | Giả định |
|---|----------|
| A1 | Người dùng có điện thoại chạy iOS 13+ hoặc Android 5.0+ |
| A2 | Người dùng hiểu khái niệm "hộp thời gian", hoặc sẽ hiểu qua phần giới thiệu ban đầu |
| A3 | Người dùng sẽ cấp quyền gửi thông báo để nhận thông báo |
| A4 | Người dùng sẽ không gỡ ứng dụng trước khi các hộp được mở (gỡ ứng dụng thì mất dữ liệu) |
| A5 | Thiết bị có đủ dung lượng cho ảnh (người dùng tự chịu trách nhiệm) |
| A6 | Đồng hồ hệ thống của thiết bị chính xác (không bị chỉnh sai cố ý) |

### 5.2 Ràng buộc

| # | Ràng buộc | Ảnh hưởng |
|---|-----------|-----------|
| C1 | Không có máy chủ/đám mây | Dữ liệu không đồng bộ giữa các thiết bị; gỡ ứng dụng thì mất dữ liệu |
| C2 | Chỉ lưu trên thiết bị | Số lượng hộp bị giới hạn bởi dung lượng thiết bị |
| C3 | Expo managed workflow (không tự sửa mã nguồn gốc iOS/Android) | Một số tính năng gốc của hệ điều hành có thể bị giới hạn |
| C4 | Chỉ ngoại tuyến | Không sao lưu/khôi phục ở v1 |
| C5 | Không có tài khoản người dùng | Không khôi phục được dữ liệu khi đổi thiết bị |
| C6 | Giao diện chỉ tiếng Việt ở v1 | Mọi chuỗi giao diện và nội dung thông báo viết bằng tiếng Việt |

### 5.3 Ngoài phạm vi (v1)

| Tính năng | Lý do |
|-----------|-------|
| Sao lưu/đồng bộ đám mây | Cần hạ tầng máy chủ |
| Chia sẻ hộp với người khác | Tính năng mạng xã hội, để v2 |
| Hộp lặp lại định kỳ | Phức tạp, đánh giá lại sau khi ra mắt v1 |
| Phân loại/gắn nhãn | Đánh giá nhu cầu sau v1 |
| Tìm kiếm/lọc | Có thể thêm nếu người dùng có nhiều hộp |
| Chụp ảnh trực tiếp | v1 chỉ lấy ảnh từ thư viện, chụp ảnh để v2 |
| Quay video/ghi âm | Phức tạp và tốn dung lượng |
| Đa ngôn ngữ | v1 chỉ tiếng Việt (C6) |
| Màn hình Cài đặt (kể cả xem lại giới thiệu ban đầu, AC 13.5) | Chưa cần ở v1 |
| Lưu bản nháp khi đang soạn hộp | Giữ luồng tạo đơn giản (AC 4.9) |
| Màn hình xem tất cả hộp đang chờ | Màn hình Chính hiện 6 hộp + dòng "và N hộp khác đang chờ" (AC 2.1) |
| Sửa câu trả lời tự đánh giá | Giữ tính nguyên bản (AC 11.7) |
| Giao diện tùy biến (chủ đề màu) | Tập trung vào trải nghiệm cốt lõi trước |

### 5.4 Rủi ro & biện pháp giảm thiểu

| Rủi ro | Khả năng xảy ra | Mức ảnh hưởng | Biện pháp |
|--------|-----------------|---------------|-----------|
| Người dùng chỉnh đồng hồ hệ thống để mở hộp sớm | Thấp | Trung bình | Chấp nhận rủi ro: hệ thống dựa trên sự tự giác |
| Mất dữ liệu khi gỡ ứng dụng | Trung bình | Cao | Cảnh báo trong phần giới thiệu ban đầu; tính năng sao lưu để v2 |
| Thông báo không đến | Thấp | Trung bình | Nhãn "Sẵn sàng mở" trong ứng dụng cho hộp `ready` |
| Bộ nhớ đầy | Thấp | Trung bình | Cảnh báo khi thêm nhiều ảnh |

---

## 6. Lịch sử thay đổi

### 1.1 (2026-11-29): chốt các câu hỏi mở của bước Thiết kế 2.1

| # | Mã | Quyết định | Mục PRD đã sửa |
|---|----|-----------|----------------|
| 1 | GĐ5.2 | v1 chỉ tiếng Việt; các câu giao diện trong PRD chuyển sang tiếng Việt | §5.2 (C6), §5.3, AC 2.4, 3.1, 3.4, 3.5, 4.8, 6.4, 7.4, 8.5, 9.2, 9.4, 11.5, 12.2, 14.1, 14.2 |
| 2 | GĐ6.1 | Đếm ngược khi còn từ 1 ngày trở lên dạng "3 ngày 5 giờ 30 phút" | AC 6.1 |
| 3 | GĐ8.1 | Chuyển `opened` khi chạm "Hoàn tất" ở bước tự đánh giá (Kỷ niệm: khi chạm "Tiếp tục"); thoát giữa chừng thì vẫn `ready` | AC 9.5, 10.7 |
| 4 | GĐ8.2 | Kỷ niệm không có câu hỏi nhưng vẫn có hiệu ứng hoài niệm, rồi vào Chi tiết | AC 8.6, 10.4 |
| 5 | GĐ2.1 | Chạm hộp `locked`: thông báo ngắn có ngày mở + đếm ngược, không mở chi tiết | AC 2.6, 5.1 |
| 6 | GĐ2.2 | Hơn 6 hộp đang chờ: dòng "và N hộp khác đang chờ", không có màn hình riêng | F2, AC 2.1, §5.3 |
| 7 | GĐ2.5 | Lưới màn hình Chính 2 cột x 3 hàng | F2, AC 2.1 |
| 8 | GĐ4.1 | Không lưu bản nháp | AC 4.9 (mới), §5.3 |
| 9 | GĐ4.3 | Nén ảnh: cạnh dài tối đa 2048 px, JPEG chất lượng 80% | AC 4.2 |
| 10 | GĐ4.4 | Câu hỏi tự đánh giá tối đa 200 ký tự; thời điểm mở cách hiện tại từ 1 phút đến 10 năm | AC 4.4, 4.5 |
| 11 | GĐ9.2 | Không sửa câu trả lời trong Lưu trữ | AC 9.5, 11.7 (mới), §5.3 |
| 12 | GĐ9.4 | Sau hiệu ứng mở thẳng màn hình Chi tiết của hộp vừa mở | AC 8.6, 10.7 |
| 13 | GĐ13.1 | Không làm màn hình Cài đặt; AC 13.5 ngoài phạm vi v1 | AC 13.5, §5.3 |
| 14 | GĐ6.3 | Giữ AC 6.3: còn dưới 1 ngày hiển thị `H:MM:SS`, chạy từng giây (vd. `5:30:45`, `0:00:45`) | AC 6.3 (giữ nguyên ý, viết rõ ví dụ) |
| 15 | GĐ11.3 | Màn hình Chi tiết hộp đã mở luôn nằm trên danh sách Lưu trữ trong ngăn xếp điều hướng (Chính → Lưu trữ → Chi tiết), dù vào từ danh sách, sau hiệu ứng (F9/F10) hay từ thông báo (F7); quay lại từ Chi tiết về danh sách Lưu trữ | AC 10.7 (đích đến), luồng F7, F9, F11, F12 |
| 16 | – | Dịch toàn bộ PRD sang tiếng Việt (giữ định danh kỹ thuật, mã F/AC; tên tính năng tiếng Anh cũ ghi trong ngoặc ở §2; không đổi nội dung yêu cầu và số hiệu AC) | Toàn bộ tài liệu; mục lục §4 sửa cho khớp tên mục thực tế "Công nghệ"; mục "4.12" đánh số lại thành 4.3 |

### 1.0 (2025-12-20)

Bản đầu tiên.

---

## Phụ lục

### A. Thuật ngữ

| Thuật ngữ | Định nghĩa |
|-----------|------------|
| Hộp thời gian (capsule) | Một "hộp" chứa nội dung do người dùng tạo, gửi cho chính mình trong tương lai |
| Khóa (lock) | Hành động đóng hộp; sau đó không thể xem/sửa/xóa |
| Thời điểm mở (`unlock_at`) | Thời điểm hộp có thể được mở |
| Sẵn sàng (`ready`) | Trạng thái hộp đã đến thời điểm mở nhưng chưa được mở |
| Câu hỏi tự đánh giá (reflection) | Câu hỏi người dùng tự đặt ra để trả lời khi mở hộp |
| Lưu trữ (archive) | Nơi chứa các hộp đã mở |

---

*Hết tài liệu*
